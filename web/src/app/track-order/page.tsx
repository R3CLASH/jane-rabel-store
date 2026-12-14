import type { Metadata } from 'next';
import TrackForm from './TrackForm';
export const metadata: Metadata = { title: 'Track your order', description: 'Check the status of your Jane Rabel order.' };
export default function TrackPage() { return <TrackForm />; }
