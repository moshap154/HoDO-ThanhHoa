import React, { useState } from 'react';
import { MapPin, Edit, X, Share2, Mail, Phone, Users, Clock } from 'lucide-react';
import { MemberLocation, MemberLocationDetail } from '../../types/mapMember';
import { PrivacyLevel } from '../../types/genealogy';

interface MemberLocationCardProps {
  member: MemberLocation;
  location: MemberLocationDetail;
  userRole: string;
  userUid: string;
  onEdit?: (location: MemberLocationDetail) => void;
  onDelete?: (locationId: string) => void;
  onViewDetails?: (location: MemberLocationDetail) => void;
  isSelected?: boolean;
  onSelect?: () => void;
}

export const MemberLocationCard: React.FC<MemberLocationCardProps> = ({
  member,
  location,
  userRole,
  userUid,
  onEdit,
  onDelete,
  onViewDetails,
  isSelected,
  onSelect,
}) => {
  const [showActions, setShowActions] = useState(false);

  const canEdit = userRole === 'member' || userRole === 'clan_admin' || userRole === 'super_admin';
  const isOwner = member.uid === userUid;
  const isLiving = !member.deceased;

  const getPrivacyIcon = (privacy: PrivacyLevel) => {
    switch (privacy) {
      case 'public':
        return <Users className="w-4 h-4 text-green-600" />;
      case 'family':
        return <Users className="w-4 h-4 text-blue-600" />;
      case 'clan_members':
      case 'branch_only':
        return <Users className="w-4 h-4 text-purple-600" />;
      case 'private':
        return <X className="w-4 h-4 text-gray-600" />;
      default:
        return <X className="w-4 h-4 text-gray-600" />;
    }
  };

  const getVerificationBadge = (status: string) => {
    const variants = {
      verified: 'bg-green-100 text-green-800',
      estimated: 'bg-yellow-100 text-yellow-800',
      uncollected: 'bg-gray-100 text-gray-800',
      draft: 'bg-blue-100 text-blue-800',
      pending_review: 'bg-orange-100 text-orange-800',
      needs_info: 'bg-red-100 text-red-800',
      rejected: 'bg-red-100 text-red-800',
      editing: 'bg-blue-100 text-blue-800',
    };

    const labels = {
      verified: 'Đã xác minh',
      estimated: 'Ước tính',
      uncollected: 'Chưa thu thập',
      draft: 'Bản nháp',
      pending_review: 'Chờ duyệt',
      needs_info: 'Cần thêm thông tin',
      rejected: 'Bị từ chối',
      editing: 'Đang chỉnh sửa',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${variants[status as keyof typeof variants] || variants.uncollected}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  const getLocationTypeIcon = (type: string) => {
    switch (type) {
      case 'hometown':
        return <MapPin className="w-4 h-4 text-green-600" />;
      case 'residence':
        return <MapPin className="w-4 h-4 text-blue-600" />;
      case 'workplace':
        return <MapPin className="w-4 h-4 text-purple-600" />;
      case 'gravesite':
        return <MapPin className="w-4 h-4 text-gray-600" />;
      case 'memorial':
        return <MapPin className="w-4 h-4 text-red-600" />;
      default:
        return <MapPin className="w-4 h-4 text-gray-600" />;
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-md p-4 border border-gray-200 hover:shadow-lg transition-shadow relative group ${isSelected ? 'ring-2 ring-blue-500' : ''}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          {getLocationTypeIcon(location.type)}
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {member.name}
            </h3>
            <p className="text-sm text-gray-600">
              {member.generationLabel} - {member.branchName}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {getPrivacyIcon(location.privacy)}
          {getVerificationBadge(location.verificationStatus)}
        </div>
      </div>

      {/* Location Details */}
      <div className="space-y-2">
        <div className="flex items-start space-x-2">
          <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">
              {location.type === 'hometown' ? 'Quê quán' :
               location.type === 'residence' ? 'Nơi ở' :
               location.type === 'workplace' ? 'Nơi làm việc' :
               location.type === 'gravesite' ? 'Mộ phần' : 'Địa điểm'}
            </p>
            <p className="text-sm text-gray-600">
              {location.address}
            </p>
            {location.provinceName && (
              <p className="text-sm text-gray-500">
                {location.provinceName}
              </p>
            )}
          </div>
        </div>

        {location.description && (
          <div className="mt-2">
            <p className="text-sm text-gray-700">{location.description}</p>
          </div>
        )}

        {location.coordinates && (
          <div className="mt-2 text-xs text-gray-500">
            Tọa độ: {location.coordinates.lat}, {location.coordinates.lng}
            <span className="ml-2">
              ({location.coordinates.precision} precision)
            </span>
          </div>
        )}

        {isLiving && location.consentStatus && (
          <div className="mt-2">
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
              location.consentStatus === 'granted'
                ? 'bg-green-100 text-green-800'
                : location.consentStatus === 'pending'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-red-100 text-red-800'
            }`}>
              <Clock className="w-3 h-3 mr-1" />
              Sự đồng ý: {location.consentStatus === 'granted' ? 'Đã đồng ý' :
                         location.consentStatus === 'pending' ? 'Chờ phản hồi' : 'Đã thu hồi'}
            </span>
          </div>
        )}

        {/* Contact Information */}
        {isLiving && location.type === 'residence' && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <p className="text-sm font-medium text-gray-900 mb-2">
              Thông tin liên hệ
            </p>
            <div className="flex space-x-2">
              <button className="flex items-center space-x-1 px-2 py-1 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 transition-colors">
                <Mail className="w-3 h-3" />
                <span className="text-xs">Email</span>
              </button>
              <button className="flex items-center space-x-1 px-2 py-1 bg-green-50 text-green-700 rounded hover:bg-green-100 transition-colors">
                <Phone className="w-3 h-3" />
                <span className="text-xs">Điện thoại</span>
              </button>
              <button className="flex items-center space-x-1 px-2 py-1 bg-purple-50 text-purple-700 rounded hover:bg-purple-100 transition-colors">
                <Share2 className="w-3 h-3" />
                <span className="text-xs">Chia sẻ</span>
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        {canEdit && (isOwner || userRole === 'clan_admin' || userRole === 'super_admin') && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <div className="flex justify-between items-center">
              {onViewDetails && (
                <button
                  onClick={() => onViewDetails(location)}
                  className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  Xem chi tiết
                </button>
              )}

              <div className="flex space-x-2">
                {onEdit && (
                  <button
                    onClick={() => onEdit(location)}
                    className="p-1 text-gray-600 hover:text-blue-600 transition-colors"
                    title="Chỉnh sửa"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                )}

                {onDelete && (
                  <button
                    onClick={() => onDelete(location.id)}
                    className="p-1 text-gray-600 hover:text-red-600 transition-colors"
                    title="Xóa"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute inset-0 border-2 border-blue-500 rounded-lg pointer-events-none">
          <div className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 rounded-tl"></div>
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-tr"></div>
          <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 rounded-bl"></div>
          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 rounded-br"></div>
        </div>
      )}

      {/* Select button */}
      {onSelect && (
        <button
          onClick={onSelect}
          className="absolute top-2 right-2 p-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors opacity-0 group-hover:opacity-100"
          title="Chọn vị trí"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </button>
      )}
    </div>
  );
};