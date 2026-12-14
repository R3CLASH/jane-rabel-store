import type { Metadata } from 'next';
import AuthForm from '../AuthForm';
export const metadata: Metadata = { title: 'Log in', robots: { index: false } };
export default function Login() { return <AuthForm mode="login" />; }
