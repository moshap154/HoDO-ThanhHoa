import React, { useState } from 'react';
import { PersonRecord } from '../types/genealogy';
import { useAuth } from '../hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Eye,
  Edit,
  MessageSquare,
  MapPin,
  Calendar,
  User,
  Crown,
  Crosshair,
  Heart,
  Info
} from 'lucide-react';

interface MemberFlashcardProps {
  member: PersonRecord;
  onClose: () => void;
  onSelect?: () => void;
  onEdit?: () => void;
  onMessage?: () => void;
  onViewMap?: () => void;
}

export const MemberFlashcard: React.FC<MemberFlashcardProps> = ({
  member,
  onClose,
  onSelect,
  onEdit,
  onMessage,
  onViewMap
}) => {
  const { user, hasPermission } = useAuth();
  const [showDetails, setShowDetails] = useState(false);

  // Check permissions for action buttons
  const canEdit = hasPermission('edit_profile', member);
  const canMessage = hasPermission('message_member', member);
  const canViewMap = hasPermission('view_location', member);
  const canSelect = hasPermission('select_member', member);

  // Format dates
  const formatDate = (date?: string) => {
    if (!date) return 'Không rõ';
    try {
      const d = new Date(date);
      return d.toLocaleDateString('vi-VN');
    } catch {
      return 'Không rõ';
    }
  };

  // Get generation label with color
  const getGenerationBadge = () => {
    const colors = {
      '1': 'bg-amber-100 text-amber-800',
      '2': 'bg-orange-100 text-orange-800',
      '3': 'bg-red-100 text-red-800',
      '4': 'bg-purple-100 text-purple-800',
      '5': 'bg-blue-100 text-blue-800',
      'default': 'bg-gray-100 text-gray-800'
    };

    const colorClass = colors[member.generation as keyof typeof colors] || colors.default;
    return (
      <Badge className={colorClass}>
        Đời {member.generation} - {member.generationLabel}
      </Badge>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 z-10"
        >
          <Crosshair className="w-5 h-5" />
        </button>

        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <User className="w-5 h-5" />
                {member.title} {member.name}
              </CardTitle>
              <CardDescription className="mt-1">
                {member.branchName} - Chi {member.sheet}
              </CardDescription>
            </div>
            {member.deceased && (
              <Badge variant="secondary" className="bg-gray-100 text-gray-700">
                Đã khuất
              </Badge>
            )}
          </div>
          {getGenerationBadge()}
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Quick Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span>Sinh: {formatDate()}</span>
            </div>
            {member.lunarDeathDate && (
              <div className="flex items-center gap-2 text-sm">
                <Heart className="w-4 h-4 text-red-500" />
                <span>Tử: {formatDate(member.lunarDeathDate)}</span>
              </div>
            )}
          </div>

          {/* Status badges */}
          <div className="flex flex-wrap gap-2">
            {member.isMartyr && (
              <Badge variant="destructive" className="bg-red-500">
                Liệt sĩ
              </Badge>
            )}
            {member.isUnknown && (
              <Badge variant="outline" className="border-dashed">
                Chưa xác minh
              </Badge>
            )}
            {member.dataStatus === 'verified' && (
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                Đã xác minh
              </Badge>
            )}
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t">
            <div className="grid grid-cols-2 gap-2">
              {/* View Details */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-2"
              >
                <Info className="w-4 h-4" />
                Chi tiết
              </Button>

              {/* Select/View Profile */}
              {canSelect && onSelect && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={onSelect}
                  className="flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  Xem hồ sơ
                </Button>
              )}

              {/* Edit */}
              {canEdit && onEdit && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onEdit}
                  className="flex items-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Sửa
                </Button>
              )}

              {/* Message */}
              {canMessage && onMessage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onMessage}
                  className="flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Nhắn tin
                </Button>
              )}

              {/* View on Map */}
              {canViewMap && onViewMap && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onViewMap}
                  className="flex items-center gap-2"
                >
                  <MapPin className="w-4 h-4" />
                  Bản đồ
                </Button>
              )}
            </div>
          </div>

          {/* Detailed Info (collapsible) */}
          {showDetails && (
            <div className="pt-4 border-t space-y-3">
              <div className="text-sm">
                <strong>Vai trò:</strong> {member.roleInUnit === 'patriarch' ? 'Trưởng tộc' :
                                  member.roleInUnit === 'spouse' ? 'Vợ/Chồng' : 'Con gái'}
              </div>
              <div className="text-sm">
                <strong>Thứ tự:</strong> {member.orderInUnit || 1}
              </div>
              <div className="text-sm">
                <strong>Tên giấy tờ:</strong> {member.paperId}
              </div>
              <div className="text-sm">
                <strong>Mã Unit:</strong> {member.unitUid}
              </div>
              {member.notes && member.notes.length > 0 && (
                <div className="text-sm">
                  <strong>Ghi chú:</strong>
                  <ul className="list-disc list-inside mt-1 text-gray-600">
                    {member.notes.slice(0, 3).map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                    {member.notes.length > 3 && (
                      <li className="text-gray-500">...và {member.notes.length - 3} ghi chú khác</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};