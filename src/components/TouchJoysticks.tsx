import React, { useEffect, useRef, useState } from 'react';
import { JoystickInput } from '../scene/CasinoEngine';

interface TouchJoysticksProps {
  active: boolean;
  disableMoveStick?: boolean;
  onMoveChange: (input: JoystickInput) => void;
  onCameraChange: (input: JoystickInput) => void;
}

interface ActiveStickState {
  touchId: number;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

const MAX_RADIUS = 46;

/**
 * Dual hidden-until-touched virtual joysticks:
 * - Left half of screen: Character movement (disabled during driving in favor of pedals + steering buttons)
 * - Right half of screen: Camera rotation
 * Completely invisible when no fingers are touching the screen.
 */
export const TouchJoysticks: React.FC<TouchJoysticksProps> = ({
  active,
  disableMoveStick = false,
  onMoveChange,
  onCameraChange,
}) => {
  const [moveStick, setMoveStick] = useState<ActiveStickState | null>(null);
  const [camStick, setCamStick] = useState<ActiveStickState | null>(null);

  const moveRef = useRef<ActiveStickState | null>(null);
  const camRef = useRef<ActiveStickState | null>(null);

  useEffect(() => {
    if (!active) {
      moveRef.current = null;
      camRef.current = null;
      setMoveStick(null);
      setCamStick(null);
      onMoveChange({ x: 0, y: 0 });
      onCameraChange({ x: 0, y: 0 });
    }
  }, [active, onMoveChange, onCameraChange]);

  useEffect(() => {
    if (disableMoveStick && moveRef.current) {
      moveRef.current = null;
      setMoveStick(null);
      onMoveChange({ x: 0, y: 0 });
    } else if (disableMoveStick) {
      onMoveChange({ x: 0, y: 0 });
    }
  }, [disableMoveStick, onMoveChange]);

  useEffect(() => {
    if (!active) return;

    const isInteractiveTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest('button, a, input, [data-ui-interactive="true"]'));
    };

    const updateStickFromCoords = (
      stick: ActiveStickState,
      clientX: number,
      clientY: number,
    ): { updated: ActiveStickState; norm: JoystickInput } => {
      const dx = clientX - stick.originX;
      const dy = clientY - stick.originY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, MAX_RADIUS);
      const angle = Math.atan2(dy, dx);
      const kx = dist > 0.001 ? Math.cos(angle) * clamped : 0;
      const ky = dist > 0.001 ? Math.sin(angle) * clamped : 0;
      return {
        updated: { ...stick, knobX: kx, knobY: ky },
        norm: {
          x: kx / MAX_RADIUS,
          y: ky / MAX_RADIUS,
        },
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isInteractiveTarget(e.target)) return;
      const halfWidth = window.innerWidth * 0.5;

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.clientX < halfWidth && !moveRef.current && !disableMoveStick) {
          const stick: ActiveStickState = {
            touchId: t.identifier,
            originX: t.clientX,
            originY: t.clientY,
            knobX: 0,
            knobY: 0,
          };
          moveRef.current = stick;
          setMoveStick(stick);
        } else if (t.clientX >= halfWidth && !camRef.current) {
          const stick: ActiveStickState = {
            touchId: t.identifier,
            originX: t.clientX,
            originY: t.clientY,
            knobX: 0,
            knobY: 0,
          };
          camRef.current = stick;
          setCamStick(stick);
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      let handled = false;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (!disableMoveStick && moveRef.current && t.identifier === moveRef.current.touchId) {
          const { updated, norm } = updateStickFromCoords(moveRef.current, t.clientX, t.clientY);
          moveRef.current = updated;
          setMoveStick(updated);
          onMoveChange(norm);
          handled = true;
        }
        if (camRef.current && t.identifier === camRef.current.touchId) {
          const { updated, norm } = updateStickFromCoords(camRef.current, t.clientX, t.clientY);
          camRef.current = updated;
          setCamStick(updated);
          onCameraChange(norm);
          handled = true;
        }
      }
      if (handled && e.cancelable) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (moveRef.current && t.identifier === moveRef.current.touchId) {
          moveRef.current = null;
          setMoveStick(null);
          onMoveChange({ x: 0, y: 0 });
        }
        if (camRef.current && t.identifier === camRef.current.touchId) {
          camRef.current = null;
          setCamStick(null);
          onCameraChange({ x: 0, y: 0 });
        }
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [active, disableMoveStick, onMoveChange, onCameraChange]);

  const renderStick = (stick: ActiveStickState | null, label: string, accentBorder: string) => {
    if (!stick) return null;
    return (
      <div
        className="fixed pointer-events-none"
        style={{
          left: stick.originX - 54,
          top: stick.originY - 54,
          width: 108,
          height: 108,
        }}
      >
        <div
          className="w-full h-full rounded-full flex items-center justify-center"
          style={{
            background: 'rgba(28, 7, 13, 0.58)',
            border: `2px solid ${accentBorder}`,
            boxShadow: '0 6px 24px rgba(0,0,0,0.45)',
          }}
        >
          <div
            className="w-11 h-11 rounded-full"
            style={{
              transform: `translate(${stick.knobX}px, ${stick.knobY}px)`,
              background: 'radial-gradient(circle at 35% 35%, #fef3c7, #f59e0b)',
              border: '2px solid #2a0812',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            }}
          />
        </div>
        <span className="block text-center text-[10px] font-semibold tracking-wider uppercase text-amber-200/85 mt-1">
          {label}
        </span>
      </div>
    );
  };

  return (
    <div data-testid="touch-joystick-layer" className="fixed inset-0 z-10 pointer-events-none">
      {renderStick(moveStick, 'Déplacer', 'rgba(251, 191, 36, 0.72)')}
      {renderStick(camStick, 'Caméra', 'rgba(251, 113, 133, 0.75)')}
    </div>
  );
};
