import React from 'react';
import { useAuth } from '../../context/AuthContext';

interface WatermarkedContentProps {
    children: React.ReactNode;
    isSensitive?: boolean;
}

const WatermarkedContent: React.FC<WatermarkedContentProps> = ({ children, isSensitive = false }) => {
    const { user } = useAuth();

    return (
        <div className="relative overflow-hidden group/watermark">
            {/* Background Pattern (hidden from screen readers) */}
            <div
                aria-hidden="true"
                className="watermark-layer absolute inset-0 pointer-events-none opacity-[0.035] dark:opacity-[0.06] select-none z-0"
                style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='160' height='80' viewBox='0 0 160 80' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext x='10' y='40' font-family='sans-serif' font-size='12' font-weight='bold' fill='%2364748b'%3EAGRORENTE%3C/text%3E%3C/svg%3E")`,
                    backgroundRepeat: 'repeat',
                    transform: 'rotate(-25deg) scale(1.5)',
                }}
            />

            {/* User Specific Traceability Watermark (hidden from screen readers) */}
            {isSensitive && user && (
                <div
                    aria-hidden="true"
                    className="watermark-layer absolute inset-0 pointer-events-none select-none z-10 grid grid-cols-3 gap-12 p-8 overflow-hidden opacity-[0.04] text-slate-600 dark:text-slate-300"
                >
                    {Array.from({ length: 12 }).map((_, i) => (
                        <div
                            key={i}
                            className="text-xs font-mono whitespace-nowrap rotate-12 flex flex-col items-center"
                        >
                            <span>{user.name || user.email}</span>
                            <span>ID: {String(user.id || '').slice(0, 8)}</span>
                            <span>AGRORENTE PROPRIETARY</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Content */}
            <div className="relative z-20">
                {children}
            </div>

            {/* Scoped CSS for print */}
            <style>{`
        @media print {
          .group\\/watermark .watermark-layer {
            opacity: 0.08 !important;
            display: grid !important;
          }
        }
      `}</style>
        </div>
    );
};

export default WatermarkedContent;
