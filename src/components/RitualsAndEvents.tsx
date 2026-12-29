import React, { useState } from 'react';
import { Bell, Calendar, Download, Flame, Landmark, Radio } from 'lucide-react';
import type {
  ClanEvent,
  ClanUnit,
  EventComment,
  FundCampaign,
  FundContribution,
  IncenseTribute,
  RoleId,
} from '../types/genealogy';
import { formatPersonDisplayName } from '../utils/genealogyParser';
import { downloadClanEventsIcs } from '../utils/dataQualityAndIcs';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';

interface RitualsAndEventsProps {
  units: ClanUnit[];
  events: ClanEvent[];
  tributes: IncenseTribute[];
  eventComments?: EventComment[];
  campaigns: FundCampaign[];
  contributions: FundContribution[];
  activeRole: RoleId;
  activeUserName: string;
  isOffline: boolean;
  preselectedIncenseUnitUid: string | null;
  onRsvpEvent: (eventId: string, status: 'going' | 'declined' | 'unsure') => void;
  onCreateEvent?: (eventDraft: Omit<ClanEvent, 'id' | 'rsvpGoing' | 'rsvpDeclined' | 'rsvpUnsure'>) => void;
  onAddEventComment?: (eventId: string, content: string) => void;
  onModerateEventComment?: (commentId: string, status: 'approved' | 'hidden') => void;
  onSubmitTribute: (tribute: Omit<IncenseTribute, 'id' | 'createdAt' | 'moderationStatus'>) => void;
  onModerateTribute: (tributeId: string, status: 'approved') => void;
  onSubmitContribution: (contrib: Omit<FundContribution, 'id' | 'createdAt' | 'status' | 'referenceCode'>) => void;
  onVerifyContribution: (contribId: string) => void;
  onOpenAncestralHall?: () => void;
  onOpenSystemSettings?: () => void;
}

export const RitualsAndEvents: React.FC<RitualsAndEventsProps> = ({
  units,
  events,
  tributes,
  eventComments = [],
  campaigns,
  contributions,
  activeRole,
  activeUserName,
  isOffline,
  preselectedIncenseUnitUid,
  onRsvpEvent,
  onCreateEvent,
  onAddEventComment,
  onModerateEventComment,
  onSubmitTribute,
  onModerateTribute,
  onSubmitContribution,
  onVerifyContribution,
  onOpenAncestralHall,
  onOpenSystemSettings,
}) => {
  const perms = ROLE_PERMISSIONS[activeRole];

  // Incense Form State
  const deceasedUnits = units.filter((u) => u.husband.deceased || u.generation <= 1);
  const [targetUnitUid, setTargetUnitUid] = useState(
    preselectedIncenseUnitUid || deceasedUnits[0]?.uid || units[0]?.uid || ''
  );
  const [tributeMsg, setTributeMsg] = useState('');
  const [tributeVisibility, setTributeVisibility] = useState<'clan_members' | 'public' | 'private'>('clan_members');

  // Create Event Modal/Inline State
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [evForm, setEvForm] = useState({
    title: '',
    category: 'hop_ho' as ClanEvent['category'],
    calendarType: 'lunar' as ClanEvent['calendarType'],
    originalDateText: '',
    solarEquivalent: '',
    locationName: 'Nhà thờ Tổ dòng họ Đỗ Tự Huy',
    branchScope: 'Toàn dòng họ',
    description: '',
  });
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Notification preferences state
  const [notifyDaysBefore, setNotifyDaysBefore] = useState('7');
  const [notifyChannel, setNotifyChannel] = useState('web');
  const [notifyDigest, setNotifyDigest] = useState('instant');
  const [notifySavedMsg, setNotifySavedMsg] = useState('');

  // Fund pledge form state (honest adapter mode)
  const [amountInput, setAmountInput] = useState('500000');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [contribNote, setContribNote] = useState('');

  const handleSendIncense = (e: React.FormEvent) => {
    e.preventDefault();
    const target = units.find((u) => u.uid === targetUnitUid);
    if (!target || !tributeMsg.trim()) return;
    onSubmitTribute({
      targetUnitUid: target.uid,
      targetName: formatPersonDisplayName(target.husband.title, target.husband.name),
      senderName: activeUserName,
      branchLabel: target.branchName,
      message: tributeMsg.trim(),
      visibility: tributeVisibility,
    });
    setTributeMsg('');
  };

  const handleRecordContribution = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) return;
    const amt = Number(amountInput);
    if (!amt || amt < 10000 || !campaigns[0]) return;
    onSubmitContribution({
      campaignId: campaigns[0].id,
      contributorName: isAnonymous ? 'Thành viên ẩn danh' : activeUserName,
      isAnonymous,
      amountVnd: amt,
      note: contribNote.trim() || 'Đăng ký chuyển khoản đóng góp',
    });
    setContribNote('');
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-50">
            Lịch Giỗ Họ, Tưởng Niệm &amp; Quỹ Minh Bạch
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Theo dõi ngày giỗ Âm lịch – Dương lịch, xác nhận họp mặt, ghi sổ lưu bút tri ân và đối soát công đức minh bạch.
          </p>
        </div>
        {onOpenAncestralHall && (
          <button
            type="button"
            onClick={onOpenAncestralHall}
            className="px-3.5 py-2 rounded-md border border-[#991B1B]/40 text-xs font-medium text-[#991B1B] dark:text-red-400 hover:bg-[#991B1B]/5 whitespace-nowrap shrink-0 min-h-[38px]"
          >
            Vào Nhà thờ Tổ →
          </button>
        )}
      </div>

      {/* Section 1: Online Incense & Memorial Altar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/60 dark:bg-[#1E1B18] rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#991B1B] dark:text-red-400">
            <Flame className="w-5 h-5" aria-hidden="true" />
            <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
              Thắp Hương &amp; Tri Ân Trực Tuyến
            </h2>
          </div>

          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            Nghi thức tưởng niệm số giúp con cháu ở xa gửi lòng thành kính nhân ngày giỗ kỵ. Hoạt động này mang ý nghĩa kết nối tinh thần, không thay thế nghi lễ truyền thống tại từ đường và phần mộ.
          </p>

          <form onSubmit={handleSendIncense} className="space-y-3 text-sm">
            <div>
              <label htmlFor="incense-target" className="block font-medium mb-1">
                Chọn tiên tổ / liệt sĩ tưởng niệm
              </label>
              <select
                id="incense-target"
                value={targetUnitUid}
                onChange={(e) => setTargetUnitUid(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
              >
                {deceasedUnits.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {formatPersonDisplayName(u.husband.title, u.husband.name)} ({u.generationLabel}
                    {u.isMartyr ? ' · Liệt sĩ' : ''})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="incense-msg" className="block font-medium mb-1">
                Lời tưởng niệm / tri ân
              </label>
              <textarea
                id="incense-msg"
                rows={3}
                required
                value={tributeMsg}
                onChange={(e) => setTributeMsg(e.target.value)}
                placeholder="Thành kính tưởng nhớ công đức tổ tiên..."
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
              />
            </div>

            <div>
              <label htmlFor="incense-vis" className="block font-medium mb-1">
                Quyền hiển thị
              </label>
              <select
                id="incense-vis"
                value={tributeVisibility}
                onChange={(e) =>
                  setTributeVisibility(e.target.value as 'clan_members' | 'public' | 'private')
                }
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[40px]"
              >
                <option value="clan_members">Chỉ thành viên dòng họ Đỗ</option>
                <option value="public">Công khai trong trang tưởng niệm</option>
                <option value="private">Lưu riêng tư cá nhân</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full px-4 py-2.5 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium min-h-[44px] flex items-center justify-center gap-2"
            >
              <Flame className="w-4 h-4" aria-hidden="true" />
              <span>Dâng hương &amp; Gửi lời tri ân</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-3">
            <h3 className="font-serif-display text-lg font-semibold">
              Sổ Lưu Bút Tưởng Niệm ({tributes.length})
            </h3>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {perms.canModerateTributes ? 'Có quyền kiểm duyệt' : 'Hiển thị theo quyền riêng tư'}
            </span>
          </div>

          <ul className="divide-y divide-stone-200/80 dark:divide-stone-800">
            {tributes.map((t) => (
              <li key={t.id} className="py-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>
                    Kính dâng: <strong className="text-stone-800 dark:text-stone-200">{t.targetName}</strong>
                  </span>
                  <span className="font-mono-tabular">
                    {new Date(t.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
                <p className="text-sm text-stone-900 dark:text-stone-100 leading-relaxed">
                  “{t.message}”
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>
                    {t.senderName} · {t.branchLabel} ·{' '}
                    {t.moderationStatus === 'approved' ? 'Đã duyệt hiển thị' : 'Chờ kiểm duyệt'}
                  </span>
                  {t.moderationStatus === 'pending' && perms.canModerateTributes && (
                    <button
                      type="button"
                      onClick={() => onModerateTribute(t.id, 'approved')}
                      className="text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
                    >
                      Duyệt công khai
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Section 2: Lunar / Solar Events & Notification Preferences */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-stone-500" aria-hidden="true" />
            <h2 className="font-serif-display text-xl font-semibold">
              Lịch Sự Kiện, Ngày Giỗ &amp; Kết Nối Trực Tuyến
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="export-ics-btn"
              onClick={() => downloadClanEventsIcs(events)}
              title="Tải tệp lịch giỗ .ics để nhập vào Google Calendar hoặc Apple Calendar"
              className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium min-h-[36px] inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Xuất lịch .ics</span>
            </button>
            {perms.canSubmitProposal && onCreateEvent && (
              <button
                type="button"
                data-testid="toggle-create-event-btn"
                onClick={() => setCreateEventOpen((v) => !v)}
                className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium min-h-[36px]"
              >
                {createEventOpen ? 'Đóng mẫu tạo sự kiện' : '+ Tạo Sự kiện / Lễ Giỗ'}
              </button>
            )}
          </div>
        </div>

        {createEventOpen && onCreateEvent && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!evForm.title.trim() || !evForm.originalDateText.trim()) return;
              onCreateEvent({
                title: evForm.title.trim(),
                category: evForm.category,
                calendarType: evForm.calendarType,
                originalDateText: evForm.originalDateText.trim(),
                solarEquivalent: evForm.solarEquivalent.trim() || 'Đang quy đổi Dương lịch',
                locationName: evForm.locationName.trim() || 'Nhà thờ Tổ dòng họ Đỗ Tự Huy',
                organizer: activeUserName,
                branchScope: evForm.branchScope.trim() || 'Toàn dòng họ',
                description: evForm.description.trim() || 'Sự kiện họp mặt và tưởng niệm dòng họ.',
                livestreamConfigured: false,
                livestreamStatusNote:
                  'Chế độ Adapter Livestream: Chưa kết nối khóa phát sóng trực tiếp từ máy chủ video.',
              });
              setEvForm({
                title: '',
                category: 'hop_ho',
                calendarType: 'lunar',
                originalDateText: '',
                solarEquivalent: '',
                locationName: 'Nhà thờ Tổ dòng họ Đỗ Tự Huy',
                branchScope: 'Toàn dòng họ',
                description: '',
              });
              setCreateEventOpen(false);
            }}
            className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/50 dark:bg-[#1E1B18] rounded-lg p-5 space-y-3 text-xs"
          >
            <div className="font-semibold text-sm">Tạo Sự kiện / Lễ Giỗ mới</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span>Tên sự kiện *</span>
                <input
                  type="text"
                  required
                  value={evForm.title}
                  onChange={(e) => setEvForm({ ...evForm, title: e.target.value })}
                  placeholder="VD: Giỗ Tổ Chi 7 hoặc Họp họ đầu Xuân"
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </label>
              <label className="space-y-1">
                <span>Loại lịch</span>
                <select
                  value={evForm.calendarType}
                  onChange={(e) =>
                    setEvForm({ ...evForm, calendarType: e.target.value as ClanEvent['calendarType'] })
                  }
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                >
                  <option value="lunar">Âm lịch</option>
                  <option value="solar">Dương lịch</option>
                </select>
              </label>
              <label className="space-y-1">
                <span>Ngày gốc *</span>
                <input
                  type="text"
                  required
                  value={evForm.originalDateText}
                  onChange={(e) => setEvForm({ ...evForm, originalDateText: e.target.value })}
                  placeholder="VD: Ngày 15 tháng 2 Âm lịch"
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </label>
              <label className="space-y-1">
                <span>Ngày Dương lịch quy đổi</span>
                <input
                  type="text"
                  value={evForm.solarEquivalent}
                  onChange={(e) => setEvForm({ ...evForm, solarEquivalent: e.target.value })}
                  placeholder="VD: 24/03/2027"
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </label>
              <label className="space-y-1">
                <span>Địa điểm</span>
                <input
                  type="text"
                  value={evForm.locationName}
                  onChange={(e) => setEvForm({ ...evForm, locationName: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </label>
              <label className="space-y-1">
                <span>Phạm vi mời</span>
                <input
                  type="text"
                  value={evForm.branchScope}
                  onChange={(e) => setEvForm({ ...evForm, branchScope: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span>Nội dung chương trình</span>
              <textarea
                rows={2}
                value={evForm.description}
                onChange={(e) => setEvForm({ ...evForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#991B1B] text-white font-medium min-h-[36px]"
              >
                Lưu sự kiện lên Lịch dòng họ
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {events.map((ev) => (
            <article
              key={ev.id}
              className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  {ev.calendarType === 'lunar' ? 'Âm lịch' : 'Dương lịch'} · {ev.branchScope}
                </div>
                <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                  {ev.title}
                </h3>
                <div className="text-xs font-medium text-[#991B1B] dark:text-red-400">
                  {ev.originalDateText}
                </div>
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  {ev.solarEquivalent} · {ev.locationName}
                </div>
                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed pt-1">
                  {ev.description}
                </p>

                {/* Honest Livestream Status */}
                <div className="mt-2 p-2.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400 flex items-start gap-2">
                  <Radio className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{ev.livestreamStatusNote}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2">
                <div className="text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                  Tham dự: <strong>{ev.rsvpGoing}</strong> · Chưa rõ: <strong>{ev.rsvpUnsure}</strong> · Vắng: <strong>{ev.rsvpDeclined}</strong>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'going', label: 'Sẽ tham dự' },
                    { id: 'unsure', label: 'Chưa chắc chắn' },
                    { id: 'declined', label: 'Không tham dự' },
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() =>
                        onRsvpEvent(ev.id, btn.id as 'going' | 'declined' | 'unsure')
                      }
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border min-h-[34px] transition-colors ${
                        ev.userRsvp === btn.id
                          ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-950'
                          : 'border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {/* Moderated Event Comments */}
                {(() => {
                  const evComments = eventComments.filter(
                    (c) =>
                      c.eventId === ev.id &&
                      (c.moderationStatus === 'approved' || perms.canModerateTributes)
                  );
                  return (
                    <div className="pt-2.5 border-t border-stone-200/70 dark:border-stone-800 space-y-2 text-xs">
                      <div className="font-medium text-stone-700 dark:text-stone-300">
                        Bình luận &amp; Trao đổi ({evComments.length})
                      </div>
                      {evComments.length > 0 && (
                        <ul className="space-y-1.5 max-h-28 overflow-y-auto">
                          {evComments.map((c) => (
                            <li
                              key={c.id}
                              className="p-2 rounded bg-stone-50 dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800 flex items-start justify-between gap-2"
                            >
                              <div>
                                <strong>{c.authorName}:</strong> {c.content}
                                {c.moderationStatus !== 'approved' && (
                                  <span className="ml-1 text-amber-700 dark:text-amber-400">
                                    ({c.moderationStatus === 'pending' ? 'Chờ duyệt' : 'Đã ẩn'})
                                  </span>
                                )}
                              </div>
                              {perms.canModerateTributes && onModerateEventComment && c.moderationStatus !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => onModerateEventComment(c.id, 'approved')}
                                  className="text-emerald-700 dark:text-emerald-400 font-medium shrink-0 hover:underline"
                                >
                                  Duyệt
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      {perms.canSubmitProposal && onAddEventComment && (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            aria-label={`Bình luận cho ${ev.title}`}
                            value={commentInputs[ev.id] || ''}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                            }
                            placeholder="Gửi lời nhắn tới ban tổ chức..."
                            className="flex-1 px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const txt = (commentInputs[ev.id] || '').trim();
                              if (!txt) return;
                              onAddEventComment(ev.id, txt);
                              setCommentInputs((prev) => ({ ...prev, [ev.id]: '' }));
                            }}
                            className="px-2.5 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium shrink-0"
                          >
                            Gửi
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </article>
          ))}
        </div>

        {/* Notification Preferences */}
        <div className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/50 dark:bg-[#1E1B18] rounded-lg p-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Bell className="w-4 h-4 text-stone-500" aria-hidden="true" />
                <span>Tùy chỉnh nhắc lịch giỗ &amp; họp họ</span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Thông báo qua Zalo/MXH/SMS yêu cầu cấu hình khóa API thực tế ở máy chủ. Hiện tại có thể cấu hình lịch báo trước và chạy kiểm tra danh sách con trực thuộc tại trang Cài đặt.
              </p>
              {onOpenSystemSettings && (
                <button
                  type="button"
                  onClick={onOpenSystemSettings}
                  className="mt-1 text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline underline-offset-4"
                >
                  Cài đặt nhắc giỗ tự động →
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="sr-only" htmlFor="notify-days">Nhắc trước</label>
              <select
                id="notify-days"
                value={notifyDaysBefore}
                onChange={(e) => setNotifyDaysBefore(e.target.value)}
                className="px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
              >
                <option value="1">Nhắc trước 1 ngày</option>
                <option value="3">Nhắc trước 3 ngày</option>
                <option value="7">Nhắc trước 7 ngày</option>
                <option value="15">Nhắc trước 15 ngày</option>
              </select>
              <label className="sr-only" htmlFor="notify-channel">Kênh nhận</label>
              <select
                id="notify-channel"
                value={notifyChannel}
                onChange={(e) => setNotifyChannel(e.target.value)}
                className="px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
              >
                <option value="web">Thông báo trên Web</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
              </select>
              <label className="sr-only" htmlFor="notify-digest">Tần suất</label>
              <select
                id="notify-digest"
                value={notifyDigest}
                onChange={(e) => setNotifyDigest(e.target.value)}
                className="px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
              >
                <option value="instant">Tức thời</option>
                <option value="weekly">Tổng hợp hằng tuần</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setNotifySavedMsg(
                    `Đã lưu tùy chọn nhắc trước ${notifyDaysBefore} ngày (${notifyChannel}).`
                  )
                }
                className="px-3 py-2 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium min-h-[38px]"
              >
                Lưu tùy chọn
              </button>
            </div>
          </div>
          {notifySavedMsg && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-2 font-medium">
              {notifySavedMsg}
            </p>
          )}
        </div>
      </section>

      {/* Section 3: Transparent Clan Fund & Honest Payment Adapter */}
      <section className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-stone-500" aria-hidden="true" />
            <h2 className="font-serif-display text-xl font-semibold">
              Quỹ Khuyến Học &amp; Tu Sửa Từ Đường
            </h2>
          </div>
          <span className="text-xs text-amber-800 dark:text-amber-300 font-medium">
            Chế độ Adapter mẫu — Không tự xác nhận thanh toán thật
          </span>
        </div>

        {campaigns.map((camp) => {
          const pct = Math.min(
            100,
            Math.round((camp.verifiedAmountVnd / camp.targetAmountVnd) * 100)
          );
          return (
            <div key={camp.id} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                <h3 className="font-semibold text-base">{camp.title}</h3>
                <p className="text-sm text-stone-600 dark:text-stone-400">{camp.description}</p>
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  Đơn vị tiếp nhận: {camp.recipientUnit}
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-mono-tabular">
                    <span>Đã đối soát: {camp.verifiedAmountVnd.toLocaleString('vi-VN')} đ</span>
                    <span>Mục tiêu: {camp.targetAmountVnd.toLocaleString('vi-VN')} đ ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                    <div
                      className="h-full bg-[#991B1B] dark:bg-red-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 bg-stone-50 dark:bg-stone-900 p-3 rounded-md border border-stone-200 dark:border-stone-800">
                  {camp.bankAdapterNote}
                </p>

                <form onSubmit={handleRecordContribution} className="space-y-2.5 pt-2 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="fund-amount" className="block text-xs font-medium mb-1">
                        Số tiền dự kiến
                      </label>
                      <input
                        id="fund-amount"
                        type="number"
                        min={10000}
                        step={50000}
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 font-mono-tabular min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label htmlFor="fund-note" className="block text-xs font-medium mb-1">
                        Nội dung ghi chú
                      </label>
                      <input
                        id="fund-note"
                        type="text"
                        value={contribNote}
                        onChange={(e) => setContribNote(e.target.value)}
                        placeholder="Ví dụ: Ủng hộ tu sửa"
                        className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[40px]"
                      />
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="w-4 h-4 accent-[#991B1B]"
                    />
                    <span>Ẩn danh trên bảng công khai</span>
                  </label>
                  <button
                    type="submit"
                    disabled={isOffline}
                    className="w-full px-4 py-2 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium disabled:opacity-45 min-h-[40px]"
                  >
                    {isOffline
                      ? 'Không hỗ trợ ghi nhận đóng góp khi ngoại tuyến'
                      : 'Tạo mã tham chiếu chờ thủ quỹ đối soát'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 overflow-x-auto">
                <h4 className="text-sm font-semibold mb-3">
                  Sổ ghi nhận đóng góp &amp; đối soát ({contributions.length})
                </h4>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400">
                      <th className="py-2 pr-3 font-semibold">Mã tham chiếu</th>
                      <th className="py-2 pr-3 font-semibold">Người đóng góp</th>
                      <th className="py-2 pr-3 font-semibold text-right">Số tiền</th>
                      <th className="py-2 pr-3 font-semibold">Trạng thái</th>
                      <th className="py-2 font-semibold text-right">Đối soát</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200/70 dark:divide-stone-800">
                    {contributions.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-3 font-mono-tabular">{c.referenceCode}</td>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium">
                            {c.isAnonymous ? 'Thành viên ẩn danh' : c.contributorName}
                          </div>
                          <div className="text-stone-500">{c.note}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono-tabular font-semibold">
                          {c.amountVnd.toLocaleString('vi-VN')} đ
                        </td>
                        <td className="py-2.5 pr-3">
                          {c.status === 'verified_by_treasurer' ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              Đã đối soát
                            </span>
                          ) : (
                            <span className="text-amber-700 dark:text-amber-400 font-medium">
                              Chờ đối soát
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          {c.status === 'awaiting_reconciliation' && perms.canReconcileFunds && (
                            <button
                              type="button"
                              onClick={() => onVerifyContribution(c.id)}
                              className="text-[#991B1B] dark:text-red-400 font-medium hover:underline"
                            >
                              Xác nhận thu
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
