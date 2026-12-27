import { useState } from 'react';
import { Moon, X } from 'lucide-react';
import type { ScriptMode, SleepTimerState } from '../types';

interface Props {
  open: boolean;
  script: ScriptMode;
  timer: SleepTimerState;
  remainingText: string | null;
  onSetMinutes: (min: number) => void;
  onSetClockTime: (hhmm: string) => void;
  onCancel: () => void;
  onClose: () => void;
}

export default function SleepTimerModal({
  open,
  script,
  timer,
  remainingText,
  onSetMinutes,
  onSetClockTime,
  onCancel,
  onClose,
}: Props) {
  const isTrad = script === 'trad';
  const [clock, setClock] = useState('23:30');

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={isTrad ? '睡眠定時' : '睡眠定时'}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="serif" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Moon size={16} color="var(--gold)" />
            {isTrad ? '睡眠定時（8 秒雙軌漸隱）' : '睡眠定时（8 秒双轨渐隐）'}
          </h3>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        {timer.mode !== 'off' && remainingText && (
          <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--gold-soft)', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem' }}>
              {isTrad ? `剩餘時間：${remainingText}` : `剩余时间：${remainingText}`}
            </span>
            <button type="button" className="btn btn-sm" onClick={() => { onCancel(); onClose(); }}>
              {isTrad ? '取消定時' : '取消定时'}
            </button>
          </div>
        )}

        <div className="muted" style={{ fontSize: '0.78rem', marginBottom: 8 }}>
          {isTrad ? '倒數停止（到點前同時漸隱朗誦與背景音景）' : '倒数停止（到点前同时渐隐朗诵与背景音景）'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
          {[10, 20, 30, 45, 60, 90].map((m) => (
            <button
              key={m}
              type="button"
              className="btn"
              onClick={() => { onSetMinutes(m); onClose(); }}
            >
              {m} {isTrad ? '分鐘' : '分钟'}
            </button>
          ))}
        </div>

        <div className="muted" style={{ fontSize: '0.78rem', marginBottom: 6 }}>
          {isTrad ? '指定時刻（早於現在自動順延明日）' : '指定时刻（早于现在自动顺延明日）'}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="time" className="field" value={clock} onChange={(e) => setClock(e.target.value)} />
          <button type="button" className="btn btn-primary" onClick={() => { onSetClockTime(clock); onClose(); }}>
            {isTrad ? '設定' : '设定'}
          </button>
        </div>
      </div>
    </div>
  );
}
