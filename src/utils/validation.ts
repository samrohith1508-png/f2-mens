import type { Address, CustomerDetails } from '../types'

export const INDIAN_STATES = [
  'Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Puducherry', 'Maharashtra', 'Goa', 'Gujarat',
  'Delhi', 'Uttar Pradesh', 'West Bengal', 'Rajasthan', 'Madhya Pradesh', 'Punjab', 'Haryana', 'Bihar', 'Odisha',
  'Assam', 'Jharkhand', 'Chhattisgarh', 'Uttarakhand', 'Himachal Pradesh', 'Jammu and Kashmir', 'Ladakh', 'Tripura',
  'Meghalaya', 'Manipur', 'Mizoram', 'Nagaland', 'Arunachal Pradesh', 'Sikkim', 'Chandigarh',
  'Andaman and Nicobar Islands', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep',
]

export type Errors<T> = Partial<Record<keyof T, string>>

export const isValidMobile = (m: string) => /^[6-9]\d{9}$/.test(m.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''))
export const normaliseMobile = (m: string) => m.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').slice(-10)
export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim())
export const isValidPincode = (p: string) => /^[1-9]\d{5}$/.test(p.trim())

export function validateCustomer(c: CustomerDetails): Errors<CustomerDetails> {
  const e: Errors<CustomerDetails> = {}
  if (c.name.trim().length < 2) e.name = 'Please enter your full name'
  if (!isValidMobile(c.mobile)) e.mobile = 'Enter a valid 10-digit Indian mobile number'
  if (c.email && c.email.trim() && !isValidEmail(c.email)) e.email = 'Enter a valid email address'
  return e
}

export function validateAddress(a: Address): Errors<Address> {
  const e: Errors<Address> = {}
  if (a.line1.trim().length < 3) e.line1 = 'House / street is required'
  if (a.area.trim().length < 2) e.area = 'Area / locality is required'
  if (a.city.trim().length < 2) e.city = 'City is required'
  if (!a.state.trim()) e.state = 'Select your state'
  if (!isValidPincode(a.pincode)) e.pincode = 'Enter a valid 6-digit pincode'
  return e
}

export const hasErrors = (e: object) => Object.keys(e).length > 0
