class ClassModel {
  final String id;
  final String name;
  final int? grade;
  final String? academicYear;

  ClassModel({
    required this.id,
    required this.name,
    this.grade,
    this.academicYear,
  });

  factory ClassModel.fromMap(Map<String, dynamic> data, String documentId) {
    return ClassModel(
      id: documentId,
      name: data['name'] ?? '',
      grade: data['grade'],
      academicYear: data['academicYear'],
    );
  }
}

class SubjectModel {
  final String id;
  final String name;
  final String? code;

  SubjectModel({
    required this.id,
    required this.name,
    this.code,
  });

  factory SubjectModel.fromMap(Map<String, dynamic> data, String documentId) {
    return SubjectModel(
      id: documentId,
      name: data['name'] ?? '',
      code: data['code'],
    );
  }
}

class StudentModel {
  final String id;
  final String name;
  final String nis;
  final String classId;
  final String gender;

  StudentModel({
    required this.id,
    required this.name,
    required this.nis,
    required this.classId,
    required this.gender,
  });

  factory StudentModel.fromMap(Map<String, dynamic> data, String documentId) {
    return StudentModel(
      id: documentId,
      name: data['name'] ?? '',
      nis: data['nis'] ?? '',
      classId: data['classId'] ?? '',
      gender: data['gender'] ?? 'L',
    );
  }
}
