import { useState } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import authApi from '../../services/authApi';

const CoverImageUpload = ({ coverImage, onImageSelect, onImageRemove, label = "Ảnh bìa" }) => {
    const [uploading, setUploading] = useState(false);
    const [showImagePicker, setShowImagePicker] = useState(false);
    const [allImages, setAllImages] = useState([]);

    // Load danh sách ảnh từ server
    const loadImages = async () => {
        try {
            const response = await authApi.get('/upload/images');
            if (response.data.success) {
                setAllImages(response.data.data);
            }
        } catch (error) {
            console.error('Error loading images:', error);
        }
    };

    // Upload ảnh mới
    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Vui lòng chọn file ảnh!');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('Kích thước file không được vượt quá 5MB!');
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await authApi.post('/upload/image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success) {
                const imageData = response.data.data;
                onImageSelect({
                    id: imageData.id,
                    path: imageData.path,
                    filename: imageData.filename,
                    originalName: imageData.originalName
                });
            }
        } catch (error) {
            console.error('Upload error:', error);
            alert('Lỗi khi tải ảnh lên: ' + (error.response?.data?.message || error.message));
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    // Mở image picker
    const handleOpenPicker = async () => {
        await loadImages();
        setShowImagePicker(true);
    };

    // Chọn ảnh từ picker
    const handleSelectFromPicker = (image) => {
        onImageSelect({
            id: image.id,
            path: image.path,
            filename: image.filename,
            originalName: image.originalName
        });
        setShowImagePicker(false);
    };

    // Lấy URL đầy đủ của ảnh
    const getImageUrl = (image) => {
        if (!image?.path) return '';
        if (image.path.startsWith('http://') || image.path.startsWith('https://')) {
            return image.path;
        }
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        const baseUrl = API_URL.replace('/api', '');
        const path = image.path.startsWith('/') ? image.path : `/${image.path}`;
        return `${baseUrl}${path}`;
    };

    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
                {label}
            </label>

            {coverImage ? (
                // Hiển thị preview ảnh đã chọn
                <div className="relative border-2 border-gray-200 rounded-lg overflow-hidden">
                    <img
                        src={getImageUrl(coverImage)}
                        alt={coverImage.originalName}
                        className="w-full h-48 object-cover"
                    />
                    <button
                        onClick={onImageRemove}
                        className="absolute top-2 right-2 bg-red-600 text-white p-2 rounded-full hover:bg-red-700 transition-colors shadow-lg"
                        title="Xóa ảnh bìa"
                    >
                        <X className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white px-3 py-2 text-sm">
                        {coverImage.originalName}
                    </div>
                </div>
            ) : (
                // Hiển thị upload area
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
                    <ImageIcon className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600 mb-3">
                        {uploading ? 'Đang tải lên...' : 'Kéo & thả hình ảnh vào đây hoặc'}
                    </p>
                    <div className="flex gap-2 justify-center">
                        <label className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileUpload}
                                className="hidden"
                                disabled={uploading}
                            />
                            <Upload className="w-4 h-4 inline mr-2" />
                            {uploading ? 'Đang tải...' : 'Chọn hình ảnh'}
                        </label>
                        <button
                            onClick={handleOpenPicker}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                            disabled={uploading}
                        >
                            <ImageIcon className="w-4 h-4 inline mr-2" />
                            Chọn từ thư viện
                        </button>
                    </div>
                    <p className="text-sm text-gray-500 mt-2">Hỗ trợ: JPG, PNG, GIF, WebP (Max 5MB)</p>
                </div>
            )}

            {/* Image Picker Modal */}
            {showImagePicker && (
                <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-auto">
                        <div className="flex justify-between items-center p-4 border-b border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900">Chọn ảnh từ thư viện</h3>
                            <button
                                onClick={() => setShowImagePicker(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6">
                            {allImages.length > 0 ? (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {allImages.map((image) => (
                                        <div
                                            key={image.id}
                                            onClick={() => handleSelectFromPicker(image)}
                                            className="cursor-pointer group"
                                        >
                                            <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-gray-200 hover:border-blue-500 transition-all">
                                                <img
                                                    src={getImageUrl(image)}
                                                    alt={image.originalName}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <p className="text-xs text-gray-600 mt-1 truncate">{image.originalName}</p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-gray-500">
                                    Chưa có hình ảnh nào trong thư viện
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CoverImageUpload;
