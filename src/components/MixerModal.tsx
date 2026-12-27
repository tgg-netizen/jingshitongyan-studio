import { useState } from 'react';
import { CloudRain, Copy, Flag, KeyRound, Moon, Play, Sparkles, Volume2, X } from 'lucide-react';
import type { AmbienceId, ByokTtsConfig, PronunciationIssue, ScriptMode, VoicesManifest } from '../types';
import { AMBIENCE_PRESETS } from '../lib/ambience';
import { auditionWithByokTts } from '../lib/loader';

interface Props {
  open: boolean;
  script: ScriptMode;
  voicesManifest: VoicesManifest | null;
  activeVolCode: string;
  voiceId: string;
  voiceVolume: number;
  ambienceId: AmbienceId;
  ambienceVolume: number;
  byokTts?: ByokTtsConfig;
  sampleText: string;
  issues: PronunciationIssue[];
  onSelectVoice: (id: string) => void;
  onVoiceVolumeChange: (v: number) => void;
  onSelectAmbience: (id: AmbienceId) => void;
  onAmbienceVolumeChange: (v: number) => void;
  onSaveByok: (cfg: ByokTtsConfig) => void;
  onClearIssues: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export default function MixerModal({
  open,
  script,
  voicesManifest,
  activeVolCode,
  voiceId,
  voiceVolume,
  ambienceId,
  ambienceVolume,
  byokTts,
  sampleText,
  issues,
  onSelectVoice,
  onVoiceVolumeChange,
  onSelectAmbience,
  onAmbienceVolumeChange,
  onSaveByok,
  onClearIssues,
  onToast,
  onClose,
}: Props) {
  const isTrad = script === 'trad';
  const [tab, setTab] = useState<'ambience' | 'voice' | 'byok' | 'issues'>('ambience');
  const [baseUrl, setBaseUrl] = useState(byokTts?.baseUrl || 'https://api.openai.com/v1');
  const [model, setModel] = useState(byokTts?.model || 'gpt-4o-mini-tts');
  const [voice, setVoice] = useState(byokTts?.voice || 'onyx');
  const [apiKey, setApiKey] = useState(byokTts?.apiKey || '');
  const [auditioning, setAuditioning] = useState(false);

  if (!open) return null;

  const focusSounds = AMBIENCE_PRESETS.filter((p) => p.category === 'focus');
  const sleepSounds = AMBIENCE_PRESETS.filter((p) => p.category === 'sleep');
  const cliCmd = `TTS_API_KEY=<YOUR_KEY> python3 scripts/generate-volume-audio.py --vol ${parseInt(activeVolCode.replace(/\D/g, ''), 10) || 1} --provider openai-compat --base-url ${baseUrl} --model ${model} --voice ${voice} --id custom-${voice}`;

  const handleAudition = async () => {
    setAuditioning(true);
    try {
      const cfg: ByokTtsConfig = { baseUrl, model, voice, apiKey };
      onSaveByok(cfg);
      const url = await auditionWithByokTts(cfg, sampleText.slice(0, 120));
      const audio = new Audio(url);
      audio.volume = voiceVolume;
      await audio.play();
      audio.onended = () => URL.revokeObjectURL(url);
      onToast(isTrad ? '正在試聽自訂 TTS 接口' : '正在试听自定义 TTS 接口');
    } catch (err) {
      onToast(err instanceof Error ? err.message : String(err));
    } finally {
      setAuditioning(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={isTrad ? '音色與背景音景' : '音色与背景音景'}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="serif" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Volume2 size={18} color="var(--seal)" />
            {isTrad ? '說書音色與背景音景' : '说书音色与背景音景'}
          </h3>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <div className="mixer-sliders-box">
          <div className="mixer-slider-row">
            <span>{isTrad ? '朗誦音量' : '朗诵音量'}</span>
            <input type="range" min={0} max={1} step={0.02} value={voiceVolume} onChange={(e) => onVoiceVolumeChange(Number(e.target.value))} />
            <span className="muted" style={{ textAlign: 'right' }}>{Math.round(voiceVolume * 100)}%</span>
          </div>
          <div className="mixer-slider-row" style={{ marginBottom: 0 }}>
            <span>{isTrad ? '背景音量' : '背景音量'}</span>
            <input type="range" min={0} max={1} step={0.02} value={ambienceVolume} onChange={(e) => onAmbienceVolumeChange(Number(e.target.value))} />
            <span className="muted" style={{ textAlign: 'right' }}>{Math.round(ambienceVolume * 100)}%</span>
          </div>
        </div>

        <div className="mixer-tabs">
          <button type="button" className={`mixer-tab ${tab === 'ambience' ? 'active' : ''}`} onClick={() => setTab('ambience')}>
            <CloudRain size={13} /> {isTrad ? '背景聲音 (10)' : '背景声音 (10)'}
          </button>
          <button type="button" className={`mixer-tab ${tab === 'voice' ? 'active' : ''}`} onClick={() => setTab('voice')}>
            <Volume2 size={13} /> {isTrad ? '朗誦音色' : '朗诵音色'}
          </button>
          <button type="button" className={`mixer-tab ${tab === 'byok' ? 'active' : ''}`} onClick={() => setTab('byok')}>
            <KeyRound size={13} /> {isTrad ? '聲音接口' : '声音接口'}
          </button>
          <button type="button" className={`mixer-tab ${tab === 'issues' ? 'active' : ''}`} onClick={() => setTab('issues')}>
            <Flag size={13} /> {isTrad ? `勘誤 (${issues.length})` : `勘误 (${issues.length})`}
          </button>
        </div>

        {tab === 'ambience' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span className="muted" style={{ fontSize: '0.78rem', flex: 1 }}>
                {isTrad
                  ? '純 Web Audio 即時合成 · 零流量離線可用 · 暫停朗誦時仍可單獨播放助眠'
                  : '纯 Web Audio 实时合成 · 零流量离线可用 · 暂停朗诵时仍可单独播放助眠'}
              </span>
              {ambienceId !== 'off' && (
                <button type="button" className="btn btn-sm" style={{ flexShrink: 0, whiteSpace: 'nowrap' }} onClick={() => onSelectAmbience('off')}>
                  {isTrad ? '關閉背景音' : '关闭背景音'}
                </button>
              )}
            </div>

            <div className="muted" style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6 }}>
              <Sparkles size={12} color="var(--jade)" /> {isTrad ? '幫助記憶 · 專注聽讀' : '帮助记忆 · 专注听读'}
            </div>
            <div className="ambience-grid">
              {focusSounds.map((s) => (
                <button key={s.id} type="button" className={`ambience-card ${ambienceId === s.id ? 'active' : ''}`} onClick={() => onSelectAmbience(ambienceId === s.id ? 'off' : s.id)}>
                  <div className="serif" style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 2 }}>{s.label[script]}</div>
                  <div className="muted" style={{ fontSize: '0.72rem', lineHeight: 1.4 }}>{s.desc[script]}</div>
                </button>
              ))}
            </div>

            <div className="muted" style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6 }}>
              <Moon size={12} color="var(--gold)" /> {isTrad ? '有益睡眠 · 睡前安神' : '有益睡眠 · 睡前安神'}
            </div>
            <div className="ambience-grid">
              {sleepSounds.map((s) => (
                <button key={s.id} type="button" className={`ambience-card ${ambienceId === s.id ? 'active' : ''}`} onClick={() => onSelectAmbience(ambienceId === s.id ? 'off' : s.id)}>
                  <div className="serif" style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 2 }}>{s.label[script]}</div>
                  <div className="muted" style={{ fontSize: '0.72rem', lineHeight: 1.4 }}>{s.desc[script]}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'voice' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(voicesManifest?.voices || []).map((v) => {
              const hasPack = Boolean(voicesManifest?.chapters?.[activeVolCode]?.[v.id]);
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`ambience-card ${voiceId === v.id ? 'active' : ''}`}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
                  onClick={() => onSelectVoice(v.id)}
                >
                  <div>
                    <div className="serif" style={{ fontWeight: 700 }}>{v.label[script]}</div>
                    <div className="muted" style={{ fontSize: '0.76rem' }}>{v.desc[script]}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <span className="badge">{v.tag[script]}</span>
                    <span className={`badge ${hasPack ? 'badge-audio' : ''}`}>
                      {hasPack ? (isTrad ? '離線包' : '离线包') : (isTrad ? '系統語音' : '系统语音')}
                    </span>
                  </div>
                </button>
              );
            })}
            <p className="faint" style={{ fontSize: '0.76rem', margin: '4px 0 0' }}>
              {isTrad
                ? '本卷未附離線 MP3 時自動平滑降級為瀏覽器 Web Speech 朗讀；亦可用 scripts/generate-volume-audio.py 按卷批量生成離線音訊包。'
                : '本卷未附离线 MP3 时自动平滑降级为浏览器 Web Speech 朗读；亦可用 scripts/generate-volume-audio.py 按卷批量生成离线音频包。'}
            </p>
          </div>
        )}

        {tab === 'byok' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p className="muted" style={{ margin: 0, fontSize: '0.78rem' }}>
              {isTrad
                ? '填寫相容 OpenAI /v1/audio/speech 的接口（僅存於本機瀏覽器，絕不上傳）。'
                : '填写兼容 OpenAI /v1/audio/speech 的接口（仅存于本机浏览器，绝不上传）。'}
            </p>
            <input className="field" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://api.openai.com/v1" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input className="field" value={model} onChange={(e) => setModel(e.target.value)} placeholder="gpt-4o-mini-tts" />
              <input className="field" value={voice} onChange={(e) => setVoice(e.target.value)} placeholder="onyx" />
            </div>
            <input className="field" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="API Key (sk-...)" />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-primary" disabled={auditioning} onClick={handleAudition}>
                <Play size={13} /> {auditioning ? (isTrad ? '生成中…' : '生成中…') : (isTrad ? '試聽當前段' : '试听当前段')}
              </button>
              <button type="button" className="btn" onClick={() => { onSaveByok({ baseUrl, model, voice, apiKey }); onToast(isTrad ? '已儲存接口設定' : '已保存接口设置'); }}>
                {isTrad ? '儲存' : '保存'}
              </button>
            </div>
            <div style={{ fontSize: '0.76rem', marginTop: 4 }} className="muted">{isTrad ? '離線批量生成分卷音訊指令：' : '离线批量生成分卷音频命令：'}</div>
            <div className="cli-snippet">{cliCmd}</div>
            <button type="button" className="btn btn-sm" onClick={() => { navigator.clipboard.writeText(cliCmd).catch(() => {}); onToast(isTrad ? '已複製指令' : '已复制命令'); }}>
              <Copy size={12} /> {isTrad ? '複製 CLI 指令' : '复制 CLI 命令'}
            </button>
          </div>
        )}

        {tab === 'issues' && (
          <div>
            {issues.length === 0 ? (
              <p className="muted" style={{ fontSize: '0.84rem' }}>
                {isTrad ? '暫無讀音勘誤記錄。' : '暂无读音勘误记录。'}
              </p>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const txt = issues.map((x) => `- vol-${String(x.volId).padStart(2, '0')} #${x.segId} [${x.voiceId}]: ${x.excerpt}`).join('\n');
                      navigator.clipboard.writeText(txt).catch(() => {});
                      onToast(isTrad ? '已複製勘誤清單' : '已复制勘误清单');
                    }}
                  >
                    <Copy size={12} /> {isTrad ? '複製全部' : '复制全部'}
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={onClearIssues}>
                    {isTrad ? '清空' : '清空'}
                  </button>
                </div>
                {issues.map((x) => (
                  <div key={x.id} style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--bg-soft)', marginBottom: 6, fontSize: '0.8rem' }}>
                    <span className="badge" style={{ marginRight: 6 }}>vol-{String(x.volId).padStart(2, '0')} #{x.segId}</span>
                    {x.excerpt}
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
