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
  onSetDual: (min: number, hhmm: string) => void;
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
  onSetDual,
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
            {isTrad ? '睡前定時關閉（8 秒雙軌漸隱）' : '睡前定时关闭（8 秒双轨渐隐）'}
          </h3>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        {timer.mode !== 'off' && remainingText && (
          <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--gold-soft)', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: '0.86rem' }}>
              <div>{isTrad ? `剩餘時間：${remainingText}` : `剩余时间：${remainingText}`}</div>
              {timer.mode === 'dual' && (
                <div className="muted" style={{ fontSize: '0.73rem', marginTop: 2 }}>
                  {isTrad
                    ? `雙保險：${timer.countdownMinutes || 30} 分鐘 / ${timer.isTomorrow ? '明日 ' : ''}${timer.clockTime || '23:30'}（${timer.winner === 'clock' ? '時刻先到' : '倒數先到'}）`
                    : `双保险：${timer.countdownMinutes || 30} 分钟 / ${timer.isTomorrow ? '明日 ' : ''}${timer.clockTime || '23:30'}（${timer.winner === 'clock' ? '时刻先到' : '倒计时先到'}）`}
                </div>
              )}
            </div>
            <button type="button" className="btn btn-sm" style={{ flexShrink: 0, whiteSpace: 'nowrap' }} onClick={() => { onCancel(); onClose(); }}>
              {isTrad ? '取消定時' : '取消定时'}
            </button>
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', marginBottom: 12 }}
          onClick={() => { onSetDual(30, clock || '23:30'); onClose(); }}
        >
          {isTrad ? `雙保險：30 分鐘 / ${clock || '23:30'} 先到停止` : `双保险：30 分钟 / ${clock || '23:30'} 先到停止`}
        </button>

        <div className="muted" style={{ fontSize: '0.78rem', marginBottom: 8 }}>
          {isTrad ? '倒數停止（到點前同時漸隱朗誦與背景音景）' : '倒计时停止（到点前同时渐隐朗诵与背景音景）'}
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
          {isTrad ? '指定時刻停止（早於現在自動順延明日）' : '指定时刻停止（早于现在自动顺延明日）'}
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
