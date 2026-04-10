import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../models/core_models.dart';
import '../models/user_model.dart';

class HomeProvider with ChangeNotifier {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  List<ClassModel> _classes = [];
  List<SubjectModel> _subjects = [];

  ClassModel? _selectedClass;
  SubjectModel? _selectedSubject;

  bool _isLoading = false;

  // Real dashboard stats
  int _attendancePercent = 0;
  int _totalJournals = 0;
  int _totalStudents = 0;

  // Teacher's recent class-subject schedule (from attendance data)
  List<Map<String, String>> _mySchedule = [];

  List<ClassModel> get classes => _classes;
  List<SubjectModel> get subjects => _subjects;

  ClassModel? get selectedClass => _selectedClass;
  SubjectModel? get selectedSubject => _selectedSubject;

  bool get isLoading => _isLoading;
  bool get canStartSession =>
      _selectedClass != null && _selectedSubject != null;
  bool get hasMultipleSubjects => _subjects.length > 1;

  int get attendancePercent => _attendancePercent;
  int get totalJournals => _totalJournals;
  int get totalStudents => _totalStudents;
  List<Map<String, String>> get mySchedule => _mySchedule;

  Future<void> loadDashboardData(UserModel guru) async {
    _isLoading = true;
    notifyListeners();

    try {
      // Fetch classes
      final classSnap = await _firestore
          .collection('classes')
          .get();
      _classes = classSnap.docs
          .map((d) => ClassModel.fromMap(d.data(), d.id))
          .toList();
      _classes.sort((a, b) => a.name.compareTo(b.name));

      // Fetch subjects: Fallback to all if subjectIds is empty
      if (guru.subjectIds.isNotEmpty) {
        final subjSnap = await _firestore
            .collection('subjects')
            .where(FieldPath.documentId, whereIn: guru.subjectIds)
            .get();
        _subjects = subjSnap.docs
            .map((d) => SubjectModel.fromMap(d.data(), d.id))
            .toList();
      } else {
        final subjSnap = await _firestore
            .collection('subjects')
            .get();
        _subjects = subjSnap.docs
            .map((d) => SubjectModel.fromMap(d.data(), d.id))
            .toList();
      }
      _subjects.sort((a, b) => a.name.compareTo(b.name));

      // Auto-select subject if teacher only teaches 1 mapel
      if (_subjects.length == 1) {
        _selectedSubject = _subjects.first;
      }

      // Fetch total students
      final studentSnap = await _firestore.collection('students').get();
      _totalStudents = studentSnap.docs.length;

      // Fetch this teacher's attendance records for stats
      final attendanceSnap = await _firestore
          .collection('attendance')
          .where('teacherId', isEqualTo: guru.id)
          .get();

      int totalHadir = 0;
      int totalRecords = 0;
      final Set<String> scheduleSet = {};
      _mySchedule = [];

      for (var doc in attendanceSnap.docs) {
        final data = doc.data();
        final records = data['records'] as List<dynamic>? ?? [];
        totalRecords += records.length;
        totalHadir += records.where((r) => r['status'] == 'hadir').length;

        // Build schedule from recent unique class-subject combos
        final classId = data['classId'] as String? ?? '';
        final subjectId = data['subjectId'] as String? ?? '';
        final comboKey = '$classId|$subjectId';
        if (!scheduleSet.contains(comboKey) && classId.isNotEmpty) {
          scheduleSet.add(comboKey);
          final className = _classes.firstWhere(
            (c) => c.id == classId,
            orElse: () => ClassModel(id: '', name: classId),
          ).name;
          final subjectName = _subjects.firstWhere(
            (s) => s.id == subjectId,
            orElse: () => SubjectModel(id: '', name: subjectId),
          ).name;
          _mySchedule.add({
            'classId': classId,
            'subjectId': subjectId,
            'className': className,
            'subjectName': subjectName,
          });
        }
      }

      _attendancePercent = totalRecords > 0
          ? ((totalHadir / totalRecords) * 100).round()
          : 0;

      // Fetch this teacher's journal count
      final journalSnap = await _firestore
          .collection('journals')
          .where('teacherId', isEqualTo: guru.id)
          .get();
      _totalJournals = journalSnap.docs.length;

    } catch (e) {
      debugPrint('Error loading dashboard: $e');
    }

    _isLoading = false;
    notifyListeners();
  }

  void selectClass(ClassModel? cls) {
    _selectedClass = cls;
    notifyListeners();
  }

  void selectSubject(SubjectModel? subj) {
    _selectedSubject = subj;
    notifyListeners();
  }

  void clearSelection() {
    _selectedClass = null;
    _selectedSubject = null;
    notifyListeners();
  }
}
