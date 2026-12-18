import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    serverExternalPackages: [
        'mongoose',
        'express',
        'multer',
        'cloudinary',
        'nodemailer',
        'razorpay',
        'bcryptjs',
        'jsonwebtoken',
        'cookie-parser',
    ],
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'res.cloudinary.com',
                pathname: '/**', // allows all paths under this hostname
            },
        ],
    },
});

export default nextConfig;
