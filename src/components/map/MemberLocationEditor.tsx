import React, { useState } from 'react';
import { X, MapPin, Edit3, Upload, Camera, Save, XCircle } from 'lucide-react';
import { MemberLocation, MemberLocationDetail } from '../../types/mapMember';
import { PrivacyLevel } from '../../types/genealogy';

interface MemberLocationEditorProps {
  member: MemberLocation;
  location?: MemberLocationDetail;
  isOpen: boolean;
  onClose: () => void;
  onSave: (location: Partial<MemberLocationDetail>) => void;
  userRole: string;
  userUid: string;
}

export const MemberLocationEditor: React.FC<MemberLocationEditorProps> = ({
  member,
  location,
  isOpen,
  onClose,
  onSave,
  userRole,
  userUid,
}) => {
  const [formData, setFormData] = useState<Partial<MemberLocationDetail>>(
    location || {
      type: 'residence',
      privacy: 'public',
      verificationStatus: 'draft',
    }
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  const isLiving = !member.deceased;
  const isOwner = member.uid === userUid;
  const canEdit = userRole === 'member' || userRole === 'clan_admin' || userRole === 'super_admin';

  const locationTypes = [
    { value: 'hometown', label: 'Quê quán' },
    { value: 'residence', label: 'Nơi ở' },
    { value: 'workplace', label: 'Nơi làm việc' },
    { value: 'gravesite', label: 'Mộ phần' },
    { value: 'memorial', label: 'Địa điểm tưởng niệm' },
    { value: 'other', label: 'Khác' },
  ];

  const privacyLevels = [
    { value: 'public', label: 'Công khai' },
    { value: 'family', label: 'Gia đình' },
    { value: 'clan_members', label: 'Thành viên họ tộc' },
    { value: 'branch_only', label: 'Chỉ chi họ' },
    { value: 'private', label: 'Riêng tư' },
  ];

  const verificationStatuses = [
    { value: 'draft', label: 'Bản nháp' },
    { value: 'pending_review', label: 'Chờ duyệt' },
    { value: 'verified', label: 'Đã xác minh' },
    { value: 'estimated', label: 'Ước tính' },
  ];

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.type) {
      newErrors.type = 'Vui lòng chọn loại địa điểm';
    }

    if (formData.type === 'gravesite' && !member.deceased) {
      newErrors.type = 'Chỉ người đã mất mới có mộ phần';
    }

    if (!formData.address?.trim()) {
      newErrors.address = 'Vui lòng điền địa chỉ';
    }

    if (formData.coordinates) {
      if (formData.coordinates.latitude < -90 || formData.coordinates.latitude > 90) {
        newErrors.latitude = 'Vĩ độ phải nằm giữa -90 và 90';
      }
      if (formData.coordinates.longitude < -180 || formData.coordinates.longitude > 180) {
        newErrors.longitude = 'Kinh độ phải nằm giữa -180 và 180';
      }
    }

    if (isLiving && formData.type === 'residence' && !formData.consentStatus) {
      newErrors.consentStatus = 'Vui lòng xác nhận sự đồng ý của người dùng';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    onSave(formData);
    onClose();
  };

  const handleCoordinateChange = (field: 'latitude' | 'longitude', value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setFormData(prev => ({
        ...prev,
        coordinates: {
          ...prev.coordinates!,
          [field]: numValue,
        },
      }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {location ? 'Chỉnh sửa địa điểm' : 'Thêm địa điểm mới'}
            </h2>
            <p className="text-sm text-gray-600">
              {member.name} - {member.generationLabel}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Location Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Loại địa điểm
            </label>
            <div className="grid grid-cols-2 gap-2">
              {locationTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: type.value as any }))}
                  className={`p-3 border rounded-lg text-left transition-colors ${
                    formData.type === type.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <MapPin className="w-4 h-4 mb-1" />
                  <span className="text-sm">{type.label}</span>
                </button>
              ))}
            </div>
            {errors.type && (
              <p className="text-sm text-red-600 mt-1">{errors.type}</p>
            )}
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Địa chỉ
            </label>
            <textarea
              value={formData.address || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Địa chỉ chi tiết"
            />
            {errors.address && (
              <p className="text-sm text-red-600 mt-1">{errors.address}</p>
            )}
          </div>

          {/* Administrative Details */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tỉnh/Thành phố
              </label>
              <input
                type="text"
                value={formData.provinceName || ''}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  provinceName: e.target.value
                }))}
                className="w-full p-2 border border-gray-300 rounded-lg"
                placeholder="VD: Hà Nội"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quận/Huyện
              </label>
              <input
                type="text"
                value={formData.districtName || ''}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  districtName: e.target.value
                }))}
                className="w-full p-2 border border-gray-300 rounded-lg"
                placeholder="VD: Ba Đình"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phường/Xã
              </label>
              <input
                type="text"
                value={formData.wardName || ''}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  wardName: e.target.value
                }))}
                className="w-full p-2 border border-gray-300 rounded-lg"
                placeholder="VD: Phúc Xá"
              />
            </div>
          </div>

          {/* Coordinates */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tọa độ (tùy chọn)
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-600">Vĩ độ</label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.latitude || ''}
                  onChange={(e) => handleCoordinateChange('latitude', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                  placeholder="21.0278"
                />
                {errors.latitude && (
                  <p className="text-sm text-red-600 mt-1">{errors.latitude}</p>
                )}
              </div>

              <div>
                <label className="text-xs text-gray-600">Kinh độ</label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.longitude || ''}
                  onChange={(e) => handleCoordinateChange('longitude', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                  placeholder="105.8342"
                />
                {errors.longitude && (
                  <p className="text-sm text-red-600 mt-1">{errors.longitude}</p>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mô tả
            </label>
            <textarea
              value={formData.description || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Thông tin thêm về địa điểm này"
            />
          </div>

          {/* Images */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Hình ảnh (tùy chọn)
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">
                Kéo và thả hình ảnh vào đây hoặc nhấp để chọn
              </p>
              <button
                type="button"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Upload className="w-4 h-4 inline mr-2" />
                Chọn hình ảnh
              </button>
            </div>
          </div>

          {/* Privacy Settings */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mức độ riêng tư
            </label>
            <div className="space-y-2">
              {privacyLevels.map((level) => (
                <label key={level.value} className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="privacy"
                    value={level.value}
                    checked={formData.privacy === level.value}
                    onChange={() => setFormData(prev => ({ ...prev, privacy: level.value as PrivacyLevel }))}
                  />
                  <span>{level.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Verification Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Trạng thái xác minh
            </label>
            <div className="space-y-2">
              {verificationStatuses.map((status) => (
                <label key={status.value} className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="verificationStatus"
                    value={status.value}
                    checked={formData.verificationStatus === status.value}
                    onChange={() => setFormData(prev => ({ ...prev, verificationStatus: status.value as any }))}
                  />
                  <span>{status.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Consent (for living people) */}
          {isLiving && formData.type === 'residence' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-blue-900 mb-2">
                Yêu cầu sự đồng ý
              </h3>
              <p className="text-sm text-blue-800 mb-3">
                Người dùng phải đồng ý chia sẻ vị trí của mình trước khi hiển thị trên bản đồ.
              </p>
              <label className="flex items-center space-x-3">
                <input
                  type="radio"
                  name="consent"
                  value="granted"
                  checked={formData.consentStatus === 'granted'}
                  onChange={() => setFormData(prev => ({ ...prev, consentStatus: 'granted' }))}
                />
                <span className="text-sm">Đã có sự đồng ý</span>
              </label>
              <label className="flex items-center space-x-3 ml-6">
                <input
                  type="radio"
                  name="consent"
                  value="pending"
                  checked={formData.consentStatus === 'pending'}
                  onChange={() => setFormData(prev => ({ ...prev, consentStatus: 'pending' }))}
                />
                <span className="text-sm">Chờ phản hồi</span>
              </label>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              disabled={!canEdit}
            >
              <Save className="w-4 h-4" />
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};