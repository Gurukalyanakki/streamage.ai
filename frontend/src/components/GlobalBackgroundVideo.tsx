import React from 'react';
import { useLocation } from 'react-router-dom';

export const GlobalBackgroundVideo: React.FC = () => {
  const location = useLocation();
  const isLandingPage =
    location.pathname === '/' ||
    location.pathname === '/landing' ||
    location.pathname === '/product' ||
    location.pathname === '/case-studies' ||
    location.pathname === '/contact';

  return (
    <div
      className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none select-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Signature CloudFront Atmospheric Background Video */}
      <video
        className={`absolute inset-0 w-full h-full object-cover pointer-events-none select-none transition-all duration-700 ${
          isLandingPage ? 'opacity-100' : 'opacity-85'
        }`}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        style={{
          filter: isLandingPage
            ? 'brightness(1.25) contrast(1.1) saturate(1.25)'
            : 'brightness(0.95) contrast(1.05) saturate(1.1)',
        }}
      >
        <source
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260809_012548_ef22562c-c0ae-4816-ad9d-f8922af4e6a7.mp4"
          type="video/mp4"
        />
      </video>

      {/* Dynamic Overlay Veil - Minimal on landing page for full luminous brightness */}
      <div
        className={`absolute inset-0 transition-colors duration-700 pointer-events-none ${
          isLandingPage ? 'bg-[#07070b]/10' : 'bg-[#07070b]/40'
        }`}
      />
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ${
          isLandingPage
            ? 'bg-gradient-to-b from-[#07070b]/20 via-transparent to-[#07070b]/40'
            : 'bg-gradient-to-b from-[#07070b]/50 via-transparent to-[#07070b]/70'
        }`}
      />

      {/* Atmospheric Radial Blooms */}
      <div
        className={`absolute top-[-10%] left-[15%] w-[650px] h-[500px] bg-indigo-600/${
          isLandingPage ? '25' : '15'
        } rounded-full blur-[140px] pointer-events-none transition-all duration-700`}
      />
      <div
        className={`absolute bottom-[-10%] right-[10%] w-[650px] h-[500px] bg-purple-600/${
          isLandingPage ? '25' : '15'
        } rounded-full blur-[140px] pointer-events-none transition-all duration-700`}
      />
    </div>
  );
};

export default GlobalBackgroundVideo;
