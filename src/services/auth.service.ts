/**
 * DEMO AUTHENTICATION. Accounts live in this browser's LocalStorage with
 * PBKDF2-hashed passwords (never plaintext). This is for demonstration only.
 * Production must use server-side auth: Argon2id/bcrypt hashing on the server,
 * HttpOnly + Secure session cookies, rate limiting and OTP verification for mobile numbers.
 */
import { DEMO_ADMIN } from '../config/site'
import type { Address, PublicUser, User } from '../types'
import { hashPassword, newSalt } from '../utils/crypto'
import { uid } from '../utils/id'
import { normaliseMobile } from '../utils/validation'
import { read, write } from './storage'

export const USERS_KEY = 'users'
export const SESSION_KEY = 'session'
const ADMIN_SESSION = 'f2mens:admin-session'

const getUsers = () => read<User[]>(USERS_KEY, [])
const strip = ({ passwordHash: _h, salt: _s, ...u }: User): PublicUser => (void _h, void _s, u)

export const getAllCustomers = (): PublicUser[] => getUsers().map(strip)

export function getCurrentUser(): PublicUser | null {
  const id = read<string | null>(SESSION_KEY, null)
  const u = id ? getUsers().find((x) => x.id === id) : undefined
  return u ? strip(u) : null
}

export async function register(input: { name: string; email: string; mobile: string; password: string; marketingOptIn: boolean }): Promise<PublicUser> {
  const users = getUsers()
  const email = input.email.trim().toLowerCase()
  const mobile = normaliseMobile(input.mobile)
  if (users.some((u) => u.email === email)) throw new Error('An account with this email already exists')
  if (users.some((u) => u.mobile === mobile)) throw new Error('An account with this mobile number already exists')
  const salt = newSalt()
  const user: User = {
    id: uid('usr'), name: input.name.trim(), email, mobile, salt,
    passwordHash: await hashPassword(input.password, salt),
    addresses: [], createdAt: new Date().toISOString(), marketingOptIn: input.marketingOptIn,
  }
  write(USERS_KEY, [...users, user])
  write(SESSION_KEY, user.id)
  return strip(user)
}

export async function login(identifier: string, password: string): Promise<PublicUser> {
  const id = identifier.trim().toLowerCase()
  const u = getUsers().find((x) => x.email === id || x.mobile === normaliseMobile(id))
  // Same error for unknown user and wrong password to avoid account enumeration.
  if (!u || (await hashPassword(password, u.salt)) !== u.passwordHash) throw new Error('Incorrect email/mobile or password')
  write(SESSION_KEY, u.id)
  return strip(u)
}

export const logout = () => write(SESSION_KEY, null)

function updateUser(id: string, fn: (u: User) => User) {
  write(USERS_KEY, getUsers().map((u) => (u.id === id ? fn(u) : u)))
}

export function updateProfile(id: string, patch: Partial<Pick<User, 'name' | 'email' | 'mobile' | 'marketingOptIn'>>) {
  const users = getUsers()
  if (patch.email && users.some((u) => u.id !== id && u.email === patch.email!.toLowerCase())) throw new Error('Email already in use')
  if (patch.mobile && users.some((u) => u.id !== id && u.mobile === normaliseMobile(patch.mobile!))) throw new Error('Mobile number already in use')
  updateUser(id, (u) => ({ ...u, ...patch, email: (patch.email ?? u.email).toLowerCase(), mobile: patch.mobile ? normaliseMobile(patch.mobile) : u.mobile }))
}

export async function changePassword(id: string, current: string, next: string) {
  const u = getUsers().find((x) => x.id === id)
  if (!u || (await hashPassword(current, u.salt)) !== u.passwordHash) throw new Error('Current password is incorrect')
  const salt = newSalt()
  const passwordHash = await hashPassword(next, salt)
  updateUser(id, (x) => ({ ...x, salt, passwordHash }))
}

export function saveAddress(userId: string, address: Address) {
  updateUser(userId, (u) => {
    const withId = { ...address, id: address.id ?? uid('adr') }
    const exists = u.addresses.some((a) => a.id === withId.id)
    return { ...u, addresses: exists ? u.addresses.map((a) => (a.id === withId.id ? withId : a)) : [...u.addresses, withId] }
  })
}

export const deleteAddress = (userId: string, addressId: string) =>
  updateUser(userId, (u) => ({ ...u, addresses: u.addresses.filter((a) => a.id !== addressId) }))

export function deleteAccount(id: string) {
  write(USERS_KEY, getUsers().filter((u) => u.id !== id))
  logout()
}

// ---------- Admin (demo) ----------
// Production: replace with server-verified admin accounts, role-based permissions
// (owner / manager / staff) and server-side authorization on every admin API.
export function adminLogin(username: string, password: string): boolean {
  const ok = username.trim() === DEMO_ADMIN.username && password === DEMO_ADMIN.password
  if (ok) sessionStorage.setItem(ADMIN_SESSION, JSON.stringify({ role: 'owner', at: Date.now() }))
  return ok
}

export const isAdminLoggedIn = () => sessionStorage.getItem(ADMIN_SESSION) != null

export function adminLogout() {
  sessionStorage.removeItem(ADMIN_SESSION)
  sessionStorage.removeItem('f2mens:admin-api-key')
}
