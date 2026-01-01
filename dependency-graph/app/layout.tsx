import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Codebase Dependency Graph',
    description: '3D interactive visualization of the codebase dependency graph',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
