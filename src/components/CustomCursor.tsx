import { useEffect, useState } from 'react';

interface Position {
  x: number;
  y: number;
}

const CustomCursor = () => {
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Check if device is mobile/touch device
    const checkMobile = () => {
      setIsMobile('ontouchstart' in window || navigator.maxTouchPoints > 0);
    };
    checkMobile();
  }, []);

  useEffect(() => {
    // Don't run cursor animation on mobile
    if (isMobile) return;

    let animationFrame: number;
    const currentPos = { x: 0, y: 0 };
    const targetPos = { x: 0, y: 0 };

    const handleMouseMove = (e: MouseEvent) => {
      targetPos.x = e.clientX;
      targetPos.y = e.clientY;
    };

    const animate = () => {
      // Smooth easing animation - higher value = faster follow
      currentPos.x += (targetPos.x - currentPos.x) * 0.35;
      currentPos.y += (targetPos.y - currentPos.y) * 0.35;

      setPosition({
        x: currentPos.x,
        y: currentPos.y,
      });

      animationFrame = requestAnimationFrame(animate);
    };

    const handleMouseEnter = (e: Event) => {
      const target = e.target as Element | null;
      if (target && typeof target.closest === 'function' && target.closest('.cursor-logo')) {
        setIsHovering(true);
      }
    };

    const handleMouseLeave = (e: Event) => {
      const target = e.target as Element | null;
      if (target && typeof target.closest === 'function' && target.closest('.cursor-logo')) {
        setIsHovering(false);
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseenter', handleMouseEnter, true);
    document.addEventListener('mouseleave', handleMouseLeave, true);
    animate();

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseenter', handleMouseEnter, true);
      document.removeEventListener('mouseleave', handleMouseLeave, true);
      cancelAnimationFrame(animationFrame);
    };
  }, [isHovering, isMobile]);

  // Don't render on mobile devices
  if (isMobile) return null;

  return (
    <div
      className="fixed pointer-events-none z-[9999] transition-all duration-300"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(-50%, -50%)',
        opacity: isHovering ? 1 : 0,
        scale: isHovering ? 1 : 0.5,
      }}
    >
      {/* Outer glow ring */}
      <div className="absolute inset-0 w-12 h-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/20 blur-md animate-pulse" />
      
      {/* Middle ring */}
      <div className="absolute inset-0 w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-400/60" />
      
      {/* Inner dot */}
      <div className="absolute inset-0 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500" />
    </div>
  );
};

export default CustomCursor;
