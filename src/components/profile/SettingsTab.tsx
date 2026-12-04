import React from 'react';
import type { ClanUnit, RoleId } from '../../types/genealogy';

interface SettingsTabProps {
  unit: ClanUnit;
  activeRole: RoleId;
  activeUserName: string;
  onUpdatePrivacySettings?: (settings: Partial<PrivacySettings>) => void;
  onUpdateNotificationSettings?: (settings: Partial<NotificationSettings>) => void;
  onUpdateProfileVisibility?: (settings: Partial<ProfileVisibility>) => void;
}

interface PrivacySettings {
  allowContactInfoVisible: boolean;
  allowPhotosVisible: boolean;
  allowBiographyVisible: boolean;
  allowRelationshipsVisible: boolean;
  allowContactEmail: boolean;
  allowContactPhone: boolean;
  allowContactEmailOthers: boolean;
  allowContactPhoneOthers: boolean;
}

interface NotificationSettings {
  notifyOnProfileUpdates: boolean;
  notifyOnRelationshipChanges: boolean;
  notifyOnFamilyEvents: boolean;
  notifyOnMessages: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
}

interface ProfileVisibility {
  visibleInPublicTree: boolean;
  visibleToMembersOnly: boolean;
  visibleToRelativesOnly: boolean;
}

export function SettingsTab({
  unit,
  activeRole,
  activeUserName,
  onUpdatePrivacySettings,
  onUpdateNotificationSettings,
  onUpdateProfileVisibility,
}: SettingsTabProps) {
  // Sample settings - in real app these would come from props or context
  const [privacySettings, setPrivacySettings] = React.useState<PrivacySettings>({
    allowContactInfoVisible: true,
    allowPhotosVisible: true,
    allowBiographyVisible: true,
    allowRelationshipsVisible: true,
    allowContactEmail: false,
    allowContactPhone: false,
    allowContactEmailOthers: false,
    allowContactPhoneOthers: false,
  });

  const [notificationSettings, setNotificationSettings] = React.useState<NotificationSettings>({
    notifyOnProfileUpdates: true,
    notifyOnRelationshipChanges: false,
    notifyOnFamilyEvents: true,
    notifyOnMessages: true,
    emailNotifications: true,
    smsNotifications: false,
  });

  const [profileVisibility, setProfileVisibility] = React.useState<ProfileVisibility>({
    visibleInPublicTree: false,
    visibleToMembersOnly: true,
    visibleToRelativesOnly: false,
  });

  const handlePrivacyChange = (key: keyof PrivacySettings, value: boolean) => {
    const newSettings = { ...privacySettings, [key]: value };
    setPrivacySettings(newSettings);
    onUpdatePrivacySettings?.(newSettings);
  };

  const handleNotificationChange = (key: keyof NotificationSettings, value: boolean) => {
    const newSettings = { ...notificationSettings, [key]: value };
    setNotificationSettings(newSettings);
    onUpdateNotificationSettings?.(newSettings);
  };

  const handleVisibilityChange = (key: keyof ProfileVisibility, value: boolean) => {
    const newSettings = { ...profileVisibility, [key]: value };
    setProfileVisibility(newSettings);
    onUpdateProfileVisibility?.(newSettings);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
          Cài đặt riêng tư & thông báo
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Quản lý quyền riêng tư và thông báo cá nhân
        </p>
      </div>

      {/* Privacy Settings */}
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
            Quyền riêng tư
          </h3>

          <div className="space-y-4">
            <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
              <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-4">
                Hiển thị thông tin cá nhân
              </h4>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      Hiển thị thông tin liên hệ
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Cho phép thành viên khác xem thông tin liên hệ
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacySettings.allowContactInfoVisible}
                      onChange={(e) => handlePrivacyChange('allowContactInfoVisible', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      Hiển thị ảnh
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Cho phép thành viên khác xem ảnh cá nhân
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacySettings.allowPhotosVisible}
                      onChange={(e) => handlePrivacyChange('allowPhotosVisible', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      Hiển thị tiểu sử
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Cho phép thành viên khác xem tiểu sử cuộc đời
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacySettings.allowBiographyVisible}
                      onChange={(e) => handlePrivacyChange('allowBiographyVisible', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      Hiển thị quan hệ gia đình
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Cho phép thành viên khác xem quan hệ gia đình
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacySettings.allowRelationshipsVisible}
                      onChange={(e) => handlePrivacyChange('allowRelationshipsVisible', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
              <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-4">
                Liên hệ trực tiếp
              </h4>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      Cho phép gửi email
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Các thành viên có thể gửi email trực tiếp đến bạn
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacySettings.allowContactEmail}
                      onChange={(e) => handlePrivacyChange('allowContactEmail', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      Cho phép gọi điện
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Các thành viên có thể xem số điện thoại và gọi
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacySettings.allowContactPhone}
                      onChange={(e) => handlePrivacyChange('allowContactPhone', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div>
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
            Thông báo
          </h3>

          <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                    Thông báo khi cập nhật hồ sơ
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Nhận thông báo khi có thay đổi hồ sơ cá nhân
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationSettings.notifyOnProfileUpdates}
                    onChange={(e) => handleNotificationChange('notifyOnProfileUpdates', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                    Thông báo thay đổi quan hệ
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Nhận thông báo khi có thay đổi quan hệ gia đình
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationSettings.notifyOnRelationshipChanges}
                    onChange={(e) => handleNotificationChange('notifyOnRelationshipChanges', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                    Thông báo sự kiện gia đình
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Nhận thông báo về ngày giỗ, Tết và sự kiện khác
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationSettings.notifyOnFamilyEvents}
                    onChange={(e) => handleNotificationChange('notifyOnFamilyEvents', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                    Thông báo tin nhắn
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Nhận thông báo khi có tin nhắn từ thành viên
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationSettings.notifyOnMessages}
                    onChange={(e) => handleNotificationChange('notifyOnMessages', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                </label>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-stone-200 dark:border-stone-700">
              <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-4">
                Cách thức nhận thông báo
              </h4>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      Email
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Gửi thông báo qua email
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationSettings.emailNotifications}
                      onChange={(e) => handleNotificationChange('emailNotifications', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                      SMS
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Gửi thông báo qua tin nhắn SMS
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationSettings.smsNotifications}
                      onChange={(e) => handleNotificationChange('smsNotifications', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Visibility */}
        <div>
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
            Tầm nhìn hồ sơ
          </h3>

          <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
            <p className="text-sm text-stone-700 dark:text-stone-300 mb-4">
              Quyết định ai có thể thấy hồ sơ cá nhân của bạn
            </p>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                    Hiển thị trong cây gia phả công khai
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Hồ sơ sẽ hiển thị cho mọi người khi duyệt cây công khai
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profileVisibility.visibleInPublicTree}
                    onChange={(e) => handleVisibilityChange('visibleInPublicTree', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                    Chỉ thành viên mới thấy
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Chỉ thành viên đã đăng nhập mới có thể xem hồ sơ
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profileVisibility.visibleToMembersOnly}
                    onChange={(e) => handleVisibilityChange('visibleToMembersOnly', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
                    Chỉ người trong họ mới thấy
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Chỉ những người có họ mới có thể xem hồ sơ
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profileVisibility.visibleToRelativesOnly}
                    onChange={(e) => handleVisibilityChange('visibleToRelativesOnly', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#059669]/20 dark:peer-focus:ring-[#059669]/20 rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-stone-600 peer-checked:bg-[#059669]"></div>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-800">
          <button className="px-4 py-2 text-sm font-medium text-white bg-[#059669] rounded-md hover:bg-[#059669]/90">
            Lưu tất cả cài đặt
          </button>
        </div>
      </div>
    </div>
  );
}