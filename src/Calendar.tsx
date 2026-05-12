import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];


const SHELL: React.CSSProperties = {
  fontFamily: 'Inter, system-ui, sans-serif',
  background: 'linear-gradient(180deg, #1e1e1e, #1a1a1a)',
  borderRadius: 16,
  padding: 20,
  boxShadow:
    'inset 0 1px 0.5px rgba(255,255,255,.14), inset 0 1px 2px rgba(255,255,255,.15), 0 10px 10px -9px rgba(0,0,0,.44), 0 20px 20px -14px rgba(0,0,0,.38), 0 0 6px rgba(0,0,0,.38)',
  width: 316,
  display: 'flex',
  flexDirection: 'column',
  position: 'relative',
};

const INSET_WELL: React.CSSProperties = {
  background: '#0c0c0c',
  borderRadius: 8,
  padding: 3,
  boxShadow: 'inset 0 .5px 0 rgba(255,255,255,.13), inset 0 2px 4px rgba(0,0,0,.55)',
  cursor: 'pointer',
};

const RAISED_CAP: React.CSSProperties = {
  background: 'linear-gradient(180deg, #2c2c2c, #232323)',
  boxShadow: 'inset 0 .5px 0 rgba(255,255,255,.12), 0 2px 3px rgba(0,0,0,.5)',
  borderRadius: 6,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'transform 120ms ease, box-shadow 120ms ease',
};

const DROPDOWN_PANEL: React.CSSProperties = {
  position: 'absolute',
  top: 72,
  left: 20,
  right: 20,
  zIndex: 100,
  background: 'linear-gradient(180deg, #202020, #191919)',
  borderRadius: 12,
  padding: 6,
  boxShadow:
    'inset 0 1px 0.5px rgba(255,255,255,.10), inset 0 1px 2px rgba(255,255,255,.18), 0 12px 24px rgba(0,0,0,.7), 0 2px 6px rgba(0,0,0,.5)',
  transformOrigin: 'top center',
};

const dropdownTransition = { duration: 0.18, ease: [0.2, 0, 0, 1] as const };
const dropdownInitial     = { opacity: 0, scale: 0.96, y: -6 };
const dropdownAnimate     = { opacity: 1, scale: 1,    y: 0  };
const dropdownExit        = { opacity: 0, scale: 0.96, y: -6 };

function buildGrid(year: number, month: number) {
  const firstDay       = new Date(year, month, 1).getDay();
  const daysInMonth    = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const cells: { date: Date; isCurrentMonth: boolean }[] = [];

  for (let i = firstDay - 1; i >= 0; i--)
    cells.push({ date: new Date(year, month - 1, daysInPrevMonth - i), isCurrentMonth: false });
  for (let d = 1; d <= daysInMonth; d++)
    cells.push({ date: new Date(year, month, d), isCurrentMonth: true });
  const rem = 42 - cells.length;
  for (let d = 1; d <= rem; d++)
    cells.push({ date: new Date(year, month + 1, d), isCurrentMonth: false });

  const rows: (typeof cells)[] = [];
  for (let i = 0; i < 6; i++) rows.push(cells.slice(i * 7, (i + 1) * 7));
  return rows;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isPastMonth(year: number, month: number, today: Date) {
  return year < today.getFullYear() || (year === today.getFullYear() && month < today.getMonth());
}

export default function Calendar() {
  const today = new Date();
  const [viewYear, setViewYear]   = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selected, setSelected]   = useState<Date | null>(null);
  const [dropdown, setDropdown]   = useState<'month' | 'year' | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [pressedBtn, setPressedBtn] = useState<string | null>(null);
  const directionRef = useRef<1 | -1>(1);
  const shellRef     = useRef<HTMLDivElement>(null);

  const PRESS_LIFT_Y  = 0;
  const PRESS_SCALE   = 0.97;
  const PRESS_DOWN_MS = 60;
  const PRESS_UP_MS   = 120;
  const HOVER_LIFT_Y  = 3;
  const REST_LIFT_Y   = 1.5;
  const BTN_PRESS_Y   = 1;

  const raisedCapPressed: React.CSSProperties = {
    ...RAISED_CAP,
    transform: `translateY(${BTN_PRESS_Y}px)`,
    boxShadow: 'inset 0 .5px 0 rgba(255,255,255,.06), inset 0 1px 3px rgba(0,0,0,.55)',
    transition: `transform ${PRESS_DOWN_MS}ms ease, box-shadow ${PRESS_DOWN_MS}ms ease`,
  };

  const grid = useMemo(() => buildGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdown) return;
    const handler = (e: MouseEvent) => {
      if (shellRef.current && !shellRef.current.contains(e.target as Node)) setDropdown(null);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [dropdown]);


  // Release pressed btn on global mouseup
  useEffect(() => {
    const handler = () => setPressedBtn(null);
    document.addEventListener('mouseup', handler);
    return () => document.removeEventListener('mouseup', handler);
  }, []);

  const prevMonth = () => {
    directionRef.current = -1;
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    directionRef.current = 1;
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const cellStyle = (date: Date, isCurrentMonth: boolean, hovered: boolean, pressed: boolean): React.CSSProperties => {
    const isSel    = selected && sameDay(date, selected);
    const isToday  = sameDay(date, today);
    const liftY    = pressed ? PRESS_LIFT_Y : hovered ? -HOVER_LIFT_Y : -REST_LIFT_Y;
    const scale    = pressed ? PRESS_SCALE : 1;
    const transform   = `translateY(${liftY}px) scale(${scale})`;
    const transition  = pressed
      ? `transform ${PRESS_DOWN_MS}ms ease, box-shadow ${PRESS_DOWN_MS}ms ease`
      : `transform ${PRESS_UP_MS}ms ease, box-shadow ${PRESS_UP_MS}ms ease`;

    if (isSel) return {
      width: 36, height: 36, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
      background: 'linear-gradient(in oklab 180deg, oklab(60.5% -0.134 0.060), oklab(40.2% -0.085 0.038))',
      boxShadow: pressed ? 'inset 0 1px 3px rgba(0,0,0,.55)' : 'inset 0 .5px 0 rgba(255,255,255,.60), 0 2px 4px rgba(0,0,0,.50)',
      transform, transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: 14, fontWeight: 500,
    };
    if (!isCurrentMonth) return {
      width: 36, height: 36, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
      background: '#0c0c0c',
      boxShadow: 'inset 0 .5px 0 rgba(255,255,255,.13), inset 0 2px 4px rgba(0,0,0,.55)',
      transform: pressed ? `scale(${PRESS_SCALE})` : 'none',
      transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: 'rgba(255,255,255,.25)', fontSize: 14, fontWeight: 400,
    };
    if (isToday) return {
      width: 36, height: 36, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
      background: 'linear-gradient(180deg, #272727, #202020)',
      boxShadow: pressed
        ? `inset 0 1px 3px rgba(0,0,0,.55), 0 0 0 1.5px rgba(34,197,94,.50)`
        : `inset 0 .5px 0 rgba(255,255,255,.11), 0 2px 4px rgba(0,0,0,.50), 0 0 0 1.5px rgba(34,197,94,.50)`,
      transform, transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#C6C6C6', fontSize: 14, fontWeight: 500,
    };
    return {
      width: 36, height: 36, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
      background: 'linear-gradient(180deg, #272727, #202020)',
      boxShadow: pressed ? 'inset 0 1px 3px rgba(0,0,0,.55)' : 'inset 0 .5px 0 rgba(255,255,255,.11), 0 2px 4px rgba(0,0,0,.50)',
      transform, transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#C6C6C6', fontSize: 14, fontWeight: 500,
    };
  };

  const monthCellStyle = (m: number, pressed: boolean): React.CSSProperties => {
    const transition = pressed
      ? `transform ${PRESS_DOWN_MS}ms ease, box-shadow ${PRESS_DOWN_MS}ms ease`
      : `transform ${PRESS_UP_MS}ms ease, box-shadow ${PRESS_UP_MS}ms ease`;
    if (m === viewMonth) return {
      flex: 1, height: 30, borderRadius: 7, cursor: 'pointer',
      background: 'linear-gradient(in oklab 180deg, oklab(60.5% -0.134 0.060), oklab(40.2% -0.085 0.038))',
      boxShadow: pressed ? 'inset 0 1px 3px rgba(0,0,0,.55)' : 'inset 0 .5px 0 rgba(255,255,255,.55), 0 2px 4px rgba(0,0,0,.50)',
      transform: pressed ? `translateY(0) scale(${PRESS_SCALE})` : 'translateY(-2px)',
      transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 12, fontWeight: 500, color: '#fff', letterSpacing: 0,
    };
    if (isPastMonth(viewYear, m, today)) return {
      flex: 1, height: 30, borderRadius: 7, cursor: 'pointer',
      background: '#0c0c0c',
      boxShadow: 'inset 0 .5px 0 rgba(255,255,255,.13), inset 0 2px 4px rgba(0,0,0,.55)',
      transform: pressed ? `scale(${PRESS_SCALE})` : 'none',
      transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,.25)', letterSpacing: 0,
    };
    return {
      flex: 1, height: 30, borderRadius: 7, cursor: 'pointer',
      background: 'linear-gradient(180deg, #2a2a2a, #222)',
      boxShadow: pressed ? 'inset 0 1px 3px rgba(0,0,0,.55)' : 'inset 0 .5px 0 rgba(255,255,255,.11), 0 2px 4px rgba(0,0,0,.5)',
      transform: pressed ? `translateY(0) scale(${PRESS_SCALE})` : 'translateY(-1.5px)',
      transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 12, fontWeight: 500, color: '#C6C6C6', letterSpacing: 0,
    };
  };

  const yearItemStyle = (y: number, pressed: boolean): React.CSSProperties => {
    const transition = pressed
      ? `transform ${PRESS_DOWN_MS}ms ease, box-shadow ${PRESS_DOWN_MS}ms ease`
      : `transform ${PRESS_UP_MS}ms ease, box-shadow ${PRESS_UP_MS}ms ease`;
    if (y === viewYear) return {
      height: 32, borderRadius: 7, cursor: 'pointer', flexShrink: 0,
      background: 'linear-gradient(in oklab 180deg, oklab(60.5% -0.134 0.060), oklab(40.2% -0.085 0.038))',
      boxShadow: pressed ? 'inset 0 1px 3px rgba(0,0,0,.55)' : 'inset 0 .5px 0 rgba(255,255,255,.55), 0 2px 4px rgba(0,0,0,.50)',
      transform: pressed ? `scale(${PRESS_SCALE})` : 'translateY(-1.5px)',
      transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 500, color: '#fff', letterSpacing: 0,
    };
    if (y < today.getFullYear()) return {
      height: 32, borderRadius: 7, cursor: 'pointer', flexShrink: 0,
      background: '#0c0c0c',
      boxShadow: 'inset 0 .5px 0 rgba(255,255,255,.08), inset 0 1px 3px rgba(0,0,0,.45)',
      transform: pressed ? `scale(${PRESS_SCALE})` : 'none',
      transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,.25)', letterSpacing: 0,
    };
    return {
      height: 32, borderRadius: 7, cursor: 'pointer', flexShrink: 0,
      background: 'linear-gradient(180deg, #2a2a2a, #222)',
      boxShadow: pressed ? 'inset 0 1px 3px rgba(0,0,0,.55)' : 'inset 0 .5px 0 rgba(255,255,255,.11), 0 2px 4px rgba(0,0,0,.5)',
      transform: pressed ? `scale(${PRESS_SCALE})` : 'translateY(-1.5px)',
      transition,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 500, color: '#C6C6C6', letterSpacing: 0,
    };
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'linear-gradient(180deg, #1c1c1c, #090909)', fontFamily: 'Inter, system-ui, sans-serif', padding: '40px 20px' }}>
      <div ref={shellRef} style={SHELL}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={INSET_WELL}
            onMouseDown={() => setPressedBtn('prev')}
            onMouseUp={() => { setPressedBtn(null); prevMonth(); }}
            onMouseLeave={() => setPressedBtn(null)}
          >
            <div style={pressedBtn === 'prev' ? { ...raisedCapPressed, width: 28, height: 28 } : { ...RAISED_CAP, width: 28, height: 28 }}>
              <svg width="6" height="9" viewBox="0 0 6 9" fill="none">
                <path d="M5 1L1 4.5L5 8" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <div style={INSET_WELL}
              onMouseDown={() => setPressedBtn('month')}
              onMouseUp={() => { setPressedBtn(null); setDropdown(d => d === 'month' ? null : 'month'); }}
              onMouseLeave={() => setPressedBtn(null)}
            >
              <div style={pressedBtn === 'month' ? { ...raisedCapPressed, height: 28, padding: '0 10px', gap: 6 } : { ...RAISED_CAP, height: 28, padding: '0 10px', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: '#C6C6C6', letterSpacing: 0, width: 30, textAlign: 'center', flexShrink: 0 }}>
                  {MONTHS_SHORT[viewMonth]}
                </span>
                <svg width="9" height="6" viewBox="0 0 9 6" fill="none">
                  <path d="M1 1L4.5 5L8 1" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <div style={INSET_WELL}
              onMouseDown={() => setPressedBtn('year')}
              onMouseUp={() => { setPressedBtn(null); setDropdown(d => d === 'year' ? null : 'year'); }}
              onMouseLeave={() => setPressedBtn(null)}
            >
              <div style={pressedBtn === 'year' ? { ...raisedCapPressed, height: 28, padding: '0 10px', gap: 6 } : { ...RAISED_CAP, height: 28, padding: '0 10px', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: '#C6C6C6', letterSpacing: 0 }}>
                  {viewYear}
                </span>
                <svg width="9" height="6" viewBox="0 0 9 6" fill="none">
                  <path d="M1 1L4.5 5L8 1" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </div>

          <div style={INSET_WELL}
            onMouseDown={() => setPressedBtn('next')}
            onMouseUp={() => { setPressedBtn(null); nextMonth(); }}
            onMouseLeave={() => setPressedBtn(null)}
          >
            <div style={pressedBtn === 'next' ? { ...raisedCapPressed, width: 28, height: 28 } : { ...RAISED_CAP, width: 28, height: 28 }}>
              <svg width="6" height="9" viewBox="0 0 6 9" fill="none">
                <path d="M1 1L5 4.5L1 8" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Month dropdown */}
        <AnimatePresence>
          {dropdown === 'month' && (
            <motion.div
              style={{ ...DROPDOWN_PANEL, display: 'flex', flexDirection: 'column', gap: 2 }}
              initial={{ opacity: 0, scale: 0.96, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: [0.2, 0, 0, 1] } }}
              exit={{ opacity: 0, scale: 0.96, y: -6, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }}
            >
              {[[0,1,2,3],[4,5,6,7],[8,9,10,11]].map((row, ri) => (
                <motion.div
                  key={ri}
                  style={{ display: 'flex', gap: 2 }}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.2, 0, 0, 1], delay: ri * 0.04 }}
                >
                  {row.map(m => {
                    const pk = `m-${m}`;
                    return (
                      <div key={m}
                        style={monthCellStyle(m, pressedBtn === pk)}
                        onMouseDown={() => setPressedBtn(pk)}
                        onMouseUp={() => { setPressedBtn(null); setViewMonth(m); setDropdown(null); }}
                        onMouseLeave={() => setPressedBtn(null)}
                      >
                        {MONTHS_SHORT[m]}
                      </div>
                    );
                  })}
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Year dropdown — 3×3 grid */}
        <AnimatePresence>
          {dropdown === 'year' && (
            <motion.div
              style={{ ...DROPDOWN_PANEL, display: 'flex', flexDirection: 'column', gap: 2 }}
              initial={dropdownInitial}
              animate={dropdownAnimate}
              exit={dropdownExit}
              transition={dropdownTransition}
            >
              {[0,1,2].map(ri => (
                <div key={ri} style={{ display: 'flex', gap: 2 }}>
                  {[0,1,2].map(ci => {
                    const y = today.getFullYear() - 4 + ri * 3 + ci;
                    const pk = `y-${y}`;
                    return (
                      <div key={y}
                        style={yearItemStyle(y, pressedBtn === pk)}
                        onMouseDown={() => setPressedBtn(pk)}
                        onMouseUp={() => { setPressedBtn(null); setViewYear(y); setDropdown(null); }}
                        onMouseLeave={() => setPressedBtn(null)}
                      >
                        {y}
                      </div>
                    );
                  })}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Day labels */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
          {DAY_LABELS.map(d => (
            <div key={d} style={{ width: 36, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 500, color: '#565656', letterSpacing: 0, flexShrink: 0 }}>
              {d}
            </div>
          ))}
        </div>

        {/* Grid — animated on month change */}
        <div style={{ overflow: 'hidden', padding: '4px 2px', margin: '-4px -2px' }}>
          <AnimatePresence mode="popLayout" custom={directionRef.current}>
            <motion.div
              key={`${viewYear}-${viewMonth}`}
              custom={directionRef.current}
              initial={{ opacity: 0, x: directionRef.current * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: directionRef.current * -24 }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 8 }}
            >
              {grid.map((row, ri) => (
                <div key={ri} style={{ display: 'flex', gap: 4 }}>
                  {row.map(({ date, isCurrentMonth }, ci) => {
                    const key = `${ri}-${ci}`;
                    return (
                      <div
                        key={ci}
                        style={cellStyle(date, isCurrentMonth, hoveredKey === key, pressedKey === key)}
                        onMouseDown={() => setPressedKey(key)}
                        onMouseUp={() => { setPressedKey(null); setSelected(date); }}
                        onMouseEnter={() => setHoveredKey(key)}
                        onMouseLeave={() => { setHoveredKey(null); setPressedKey(null); }}
                      >
                        {date.getDate()}
                      </div>
                    );
                  })}
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
