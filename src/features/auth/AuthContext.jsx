import { createContext, useContext, useState, useEffect } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsubscribe = () => {}
    try {
      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          setUser(firebaseUser)
          try {
            let userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
            let userDataToSet = null;

            if (userDoc.exists()) {
              userDataToSet = { id: userDoc.id, ...userDoc.data() }
            } else {
              // Fallback: Check if user exists by Email (since Admin created them in Web Admin with random ID)
              const q = query(collection(db, 'users'), where('email', '==', firebaseUser.email))
              const qSnap = await getDocs(q)
              
              if (!qSnap.empty) {
                userDoc = qSnap.docs[0]
                userDataToSet = { id: userDoc.id, ...userDoc.data() }
              } else {
                // If completely new (e.g. first admin)
                userDataToSet = {
                  id: firebaseUser.uid,
                  email: firebaseUser.email,
                  name: firebaseUser.displayName || 'Admin',
                  role: 'admin',
                }
              }
            }
            setUserData(userDataToSet)
          } catch (err) {
            console.error('Error fetching user data:', err)
            setUserData({
              id: firebaseUser.uid,
              email: firebaseUser.email,
              name: 'Admin',
              role: 'admin',
            })
          }
        } else {
          setUser(null)
          setUserData(null)
        }
        setLoading(false)
      }, (error) => {
        console.error('Auth state error:', error)
        setLoading(false)
      })
    } catch (err) {
      console.error('Firebase auth init error:', err)
      setLoading(false)
    }
    return () => unsubscribe()
  }, [])

  const login = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password)
    return result
  }

  const logout = async () => {
    await signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ user, userData, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export default AuthContext
