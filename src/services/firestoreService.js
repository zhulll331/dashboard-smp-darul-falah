import { db } from '@/lib/firebase'
import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, onSnapshot
} from 'firebase/firestore'

// ─── Generic Firestore helpers ───
export async function getAll(col, constraints = [], sortField = null, sortDir = 'asc') {
  const q = query(collection(db, col), ...constraints)
  const snap = await getDocs(q)
  let results = snap.docs.map((d) => ({ id: d.id, ...d.data() }))

  // Client-side sorting to avoid composite index requirements
  if (sortField) {
    results.sort((a, b) => {
      const valA = a[sortField] ?? ''
      const valB = b[sortField] ?? ''
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDir === 'asc' ? valA - valB : valB - valA
      }
      const strA = String(valA).toLowerCase()
      const strB = String(valB).toLowerCase()
      return sortDir === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA)
    })
  }

  return results
}

export async function getById(col, id) {
  const snap = await getDoc(doc(db, col, id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function create(col, data) {
  const ref = await addDoc(collection(db, col), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function update(col, id, data) {
  await updateDoc(doc(db, col, id), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function remove(col, id) {
  await deleteDoc(doc(db, col, id))
}

export function subscribe(col, callback, constraints = []) {
  const q = query(collection(db, col), ...constraints)
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    callback(data)
  })
}

// ─── Teachers ───
// Only use where(), sort client-side — no composite index needed
export const getTeachers = () => getAll('users', [where('role', '==', 'guru')], 'name')
export const getTeacher = (id) => getById('users', id)
export const createTeacher = (data) => create('users', { ...data, role: 'guru', isActive: true })
export const updateTeacher = (id, data) => update('users', id, data)
export const deleteTeacher = (id) => remove('users', id)
export const subscribeTeachers = (cb) => subscribe('users', cb, [where('role', '==', 'guru')])
export const bulkCreateTeachers = async (teachers) => {
  const results = []
  for (const t of teachers) {
    const id = await create('users', { ...t, role: 'guru', isActive: true })
    results.push(id)
  }
  return results
}

// ─── Students ───
export const getStudents = () => getAll('students', [], 'name')
export const getStudentsByClass = (classId) => getAll('students', [where('classId', '==', classId)], 'name')
export const createStudent = (data) => create('students', { ...data, isActive: true })
export const updateStudent = (id, data) => update('students', id, data)
export const deleteStudent = (id) => remove('students', id)
export const bulkCreateStudents = async (students) => {
  const results = []
  for (const s of students) {
    const id = await create('students', { ...s, isActive: true })
    results.push(id)
  }
  return results
}

// ─── Classes ───
export const getClasses = () => getAll('classes', [], 'name')
export const createClass = (data) => create('classes', data)
export const updateClass = (id, data) => update('classes', id, data)
export const deleteClass = (id) => remove('classes', id)

// ─── Subjects ───
export const getSubjects = () => getAll('subjects', [], 'name')
export const createSubject = (data) => create('subjects', data)
export const updateSubject = (id, data) => update('subjects', id, data)
export const deleteSubject = (id) => remove('subjects', id)

// ─── Attendance ───
export const getAttendance = () => getAll('attendance', [], 'createdAt', 'desc')
export const getAttendanceByDate = (date) => {
  const start = new Date(date); start.setHours(0, 0, 0, 0)
  const end = new Date(date); end.setHours(23, 59, 59, 999)
  return getAll('attendance', [where('date', '>=', start), where('date', '<=', end)])
}
export const createAttendance = (data) => create('attendance', data)
export const subscribeAttendance = (cb, constraints = []) => subscribe('attendance', cb, constraints)

// ─── Journals ───
export const getJournals = () => getAll('journals', [], 'createdAt', 'desc')
export const updateJournal = (id, data) => update('journals', id, data)
export const subscribeJournals = (cb, constraints = []) => subscribe('journals', cb, constraints)

// ─── Grades ───
export const getGrades = () => getAll('grades', [], 'createdAt', 'desc')
export const getGradesByClass = (classId, subjectId) =>
  getAll('grades', [where('classId', '==', classId), where('subjectId', '==', subjectId)])

// ─── Notifications ───
export const getNotifications = () => getAll('notifications', [], 'createdAt', 'desc')
export const createNotification = (data) => create('notifications', data)

// ─── Academic Years ───
export const getAcademicYears = () => getAll('academicYears', [], 'year', 'desc')
export const createAcademicYear = (data) => create('academicYears', data)
export const updateAcademicYear = (id, data) => update('academicYears', id, data)

// ─── Daily Attendance (Global Students) ───
export const getDailyAttendance = () => getAll('dailyAttendance', [], 'createdAt', 'desc')
export const createDailyAttendance = (data) => create('dailyAttendance', data)
export const updateDailyAttendance = (id, data) => update('dailyAttendance', id, data)

// ─── Teacher Attendance (Global Teachers) ───
export const getTeacherAttendance = () => getAll('teacherAttendance', [], 'createdAt', 'desc')
export const createTeacherAttendance = (data) => create('teacherAttendance', data)
export const updateTeacherAttendance = (id, data) => update('teacherAttendance', id, data)
