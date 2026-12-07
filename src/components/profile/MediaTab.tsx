import React from 'react';
import type { ClanUnit, RoleId } from '../../types/genealogy';

interface MediaTabProps {
  unit: ClanUnit;
  activeRole: RoleId;
  activeUserName: string;
  onSelectMedia?: (mediaId: string) => void;
}

export function MediaTab({
  unit,
  activeRole,
  activeUserName,
  onSelectMedia,
}: MediaTabProps) {
  // Sample media data - in real app this would come from props or API
  const mediaItems = [
    {
      id: 'photo-1',
      type: 'photo' as const,
      url: (unit.husband as any).portraitUrl || '',
      title: 'Ảnh chân dung chính',
      description: 'Ảnh được chụp vào năm 2020',
      uploadedAt: '2023-01-15',
    },
    {
      id: 'photo-2',
      type: 'photo' as const,
      url: '', // Placeholder
      title: 'Ảnh gia đình',
      description: 'Cả gia đình chụp ảnh cùng nhau',
      uploadedAt: '2023-02-20',
    },
    {
      id: 'doc-1',
      type: 'document' as const,
      url: '', // Placeholder
      title: 'Bằng cấp đại học',
      description: 'Sao chụp bằng cử nhân',
      uploadedAt: '2023-03-10',
    },
    {
      id: 'audio-1',
      type: 'audio' as const,
      url: '', // Placeholder
      title: 'Ghi âm kể chuyện',
      description: 'Kể về kỷ niệm tuổi thơ',
      uploadedAt: '2023-04-05',
    },
  ];

  const photos = mediaItems.filter(item => item.type === 'photo');
  const documents = mediaItems.filter(item => item.type === 'document');
  const audio = mediaItems.filter(item => item.type === 'audio');

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
          Hình ảnh - Tư liệu
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Quản lý và xem các tài liệu, hình ảnh cá nhân
        </p>
      </div>

      {/* Upload Section */}
      <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
          Tải lên tài liệu mới
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#059669]/10 flex items-center justify-center mb-2">
              <svg className="w-6 h-6 text-[#059669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Tải ảnh
            </span>
          </button>

          <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#059669]/10 flex items-center justify-center mb-2">
              <svg className="w-6 h-6 text-[#059669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Tài liệu
            </span>
          </button>

          <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#059669]/10 flex items-center justify-center mb-2">
              <svg className="w-6 h-6 text-[#059669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Âm thanh
            </span>
          </button>

          <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#059669]/10 flex items-center justify-center mb-2">
              <svg className="w-6 h-6 text-[#059669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
            </div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Video
            </span>
          </button>
        </div>

        <div className="mt-4">
          <button className="text-sm text-[#059669] font-medium hover:text-[#059669]/80">
            + Xem tất cả tệp đã tải lên
          </button>
        </div>
      </div>

      {/* Photos Section */}
      {photos.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
              Ảnh ({photos.length})
            </h3>
            <button className="text-sm text-[#059669] font-medium hover:text-[#059669]/80">
              Tải thêm
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {photos.map((photo) => (
              <PhotoCard
                key={photo.id}
                media={photo}
                onSelectMedia={onSelectMedia}
              />
            ))}
          </div>
        </div>
      )}

      {/* Documents Section */}
      {documents.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
              Tài liệu ({documents.length})
            </h3>
            <button className="text-sm text-[#059669] font-medium hover:text-[#059669]/80">
              Tải thêm
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {documents.map((doc) => (
              <DocumentCard
                key={doc.id}
                media={doc}
                onSelectMedia={onSelectMedia}
              />
            ))}
          </div>
        </div>
      )}

      {/* Audio Section */}
      {audio.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
              Ghi âm ({audio.length})
            </h3>
            <button className="text-sm text-[#059669] font-medium hover:text-[#059669]/80">
              Tải thêm
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {audio.map((audioItem) => (
              <AudioCard
                key={audioItem.id}
                media={audioItem}
                onSelectMedia={onSelectMedia}
              />
            ))}
          </div>
        </div>
      )}

      {/* Media Timeline */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
          Dòng thời gian tài liệu
        </h3>

        <div className="space-y-4">
          {[
            {
              date: '2023',
              items: [
                { type: 'photo', title: 'Ảnh kỷ niệm 80 tuổi' },
                { type: 'document', title: 'Hồ sơ hưu trí' },
              ]
            },
            {
              date: '2020',
              items: [
                { type: 'photo', title: 'Ảnh gia đình Tết Nguyên đán' },
                { type: 'audio', title: 'Ghi âm kể chuyện' },
              ]
            },
          ].map((yearGroup, index) => (
            <div key={index} className="border-l-4 border-stone-200 dark:border-stone-700 pl-4">
              <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-2">
                {yearGroup.date}
              </h4>
              <div className="space-y-2">
                {yearGroup.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      item.type === 'photo' ? 'bg-[#059669]' :
                      item.type === 'document' ? 'bg-[#2563eb]' :
                      'bg-[#7c3aed]'
                    }`}></div>
                    <span className="text-sm text-stone-700 dark:text-stone-300">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface MediaItem {
  id: string;
  type: 'photo' | 'document' | 'audio' | 'video';
  url: string;
  title: string;
  description: string;
  uploadedAt: string;
}

interface MediaCardProps {
  media: MediaItem;
  onSelectMedia?: (mediaId: string) => void;
}

function PhotoCard({ media, onSelectMedia }: MediaCardProps) {
  return (
    <div
      className="aspect-square bg-white dark:bg-stone-800 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 hover:shadow-md transition-shadow cursor-pointer relative group"
      onClick={() => onSelectMedia?.(media.id)}
    >
      {media.url ? (
        <img
          src={media.url}
          alt={media.title}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-stone-100 dark:bg-stone-700 flex items-center justify-center">
          <svg className="w-12 h-12 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      )}

      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
        <svg className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      </div>

      <div className="p-3">
        <h4 className="font-medium text-stone-950 dark:text-stone-50 text-sm truncate">
          {media.title}
        </h4>
        <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
          {new Date(media.uploadedAt).toLocaleDateString('vi-VN')}
        </p>
      </div>
    </div>
  );
}

function DocumentCard({ media, onSelectMedia }: MediaCardProps) {
  return (
    <div
      className="bg-white dark:bg-stone-800 rounded-lg p-4 border border-stone-200 dark:border-stone-700 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => onSelectMedia?.(media.id)}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded bg-[#059669]/10 flex items-center justify-center flex-shrink-0">
          <svg className="w-6 h-6 text-[#059669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-stone-950 dark:text-stone-50 truncate">
            {media.title}
          </h4>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
            {media.description}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {new Date(media.uploadedAt).toLocaleDateString('vi-VN')}
            </span>
            <span className="text-xs px-2 py-1 bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-400 rounded">
              PDF
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AudioCard({ media, onSelectMedia }: MediaCardProps) {
  return (
    <div
      className="bg-white dark:bg-stone-800 rounded-lg p-4 border border-stone-200 dark:border-stone-700 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => onSelectMedia?.(media.id)}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded bg-[#7c3aed]/10 flex items-center justify-center flex-shrink-0">
          <svg className="w-6 h-6 text-[#7c3aed]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-stone-950 dark:text-stone-50 truncate">
            {media.title}
          </h4>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
            {media.description}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {new Date(media.uploadedAt).toLocaleDateString('vi-VN')}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-400 rounded">
                {media.type === 'audio' ? 'Âm thanh' : 'Video'}
              </span>
              <button className="text-xs text-[#059669] hover:text-[#059669]/80">
                Phát
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}