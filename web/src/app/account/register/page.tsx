import type { Metadata } from 'next';
import AuthForm from '../AuthForm';
export const metadata: Metadata = { title: 'Create account', robots: { index: false } };
export default function Register() { return <AuthForm mode="register" />; }
