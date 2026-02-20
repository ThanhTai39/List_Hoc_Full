import React, { useState, useEffect } from "react";
import { httpss } from "../../../../utils/host";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export default function ManageImage() {
  const [formData, setFormData] = useState({
    location: "dot4_66x",
    background_image: "",
    wheel_image: "",
    description: "",
    is_active: true,
  });

  const [selectedFiles, setSelectedFiles] = useState({
    background: null,
    wheel: null,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({
    background: 0,
    wheel: 0,
  });

  // State for prize list and location from params
  const [prizeList, setPrizeList] = useState([]);
  const [locationId, setLocationId] = useState(null);
  const [loadingPrizes, setLoadingPrizes] = useState(false);

  // State preview ảnh start
  const [preview, setPreview] = useState({
    background: null, // URL ảnh hiện tại hoặc xem trước
    wheel: null, // để hiển thị preview cho wheel
  });

  // ✅ Lấy dữ liệu ban đầu từ API khi vào trang
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const res = await fetch(`${httpss}/apis_v1/quaysomanage?location=dot4_66x`);
        if (!res.ok) throw new Error("Không thể tải dữ liệu ban đầu!");
        const result = await res.json();

        if (result.status && result.data && result.data.length > 0) {
          const config = result.data[0];

          // ✅ Gán dữ liệu lấy được vào formData
          setFormData({
            location: config.location || "dot4_66x",
            background_image: config.background_image ? encodeURI(config.background_image) : "",
            wheel_image: config.wheel_image ? encodeURI(config.wheel_image) : "",
            description: config.description || "",
            is_active: config.is_active ?? true,
          });

          // ✅ Hiển thị ảnh xem trước (có encode để tránh lỗi khoảng trắng)
          setPreview({
            background: encodeURI(config.background_image || ""),
            wheel: encodeURI(config.wheel_image || ""),
          });

          console.log("✅ Dữ liệu ban đầu:", config);
        } else {
          console.warn("⚠️ Không có dữ liệu cấu hình từ API");
        }
      } catch (error) {
        console.error("❌ Lỗi khi tải dữ liệu ban đầu:", error);
      }
    };

    fetchInitialData();
  }, []);

  // State preview ảnh end

  // Danh sách locations
  const locationOptions = [
    { value: "dot4_66x", label: "Dot4 - 66x" },
    { value: "dot4_HEC", label: "Dot4 - HEC" },
    { value: "dot4_624", label: "Dot4 - 624" },
    { value: "dot4_613", label: "Dot4 - 613" },
    { value: "dot4_615", label: "Dot4 - 615" },
    { value: "dot4Sinhvien2025_624", label: "Dot4 - Sinh viên 2025 624" },
    { value: "dot4Sinhvien2025_613", label: "Dot4 - Sinh viên 2025 613" },
    { value: "dot4Sinhvien2025_HEC", label: "Dot4 - Sinh viên 2025 HEC" },
    {
      value: "dot4Sinhvien2025_615_66x",
      label: "Dot4 - Sinh viên 2025 615 66x",
    },
    { value: "dot4Sinhvien2025_online", label: "Dot4 - Sinh viên 2025 Online" },
    { value: "dot4SinhvienXuatSac2025", label: "Dot4 - Sinh viên 2025 Xuất Sắc" },
    { value: "hho", label: "Ngày hội sinh viên" },
  ];

  // Cấu hình S3 Client
  const s3 = new S3Client({
    region: "ap-southeast-1",
    endpoint: "https://s3.hcm-1.cloud.cmctelecom.vn",
    s3ForcePathStyle: true,
    credentials: {
      accessKeyId: "GR7KAP0U4W68Y5YPZMRG",
      secretAccessKey: "4LBh7rMbCv4D53zrRDm4CPeGkEzrWZPBnxTsMU0C",
    },
  });

  // Xử lý thay đổi input
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Xử lý chọn file với validation
  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      // Kiểm tra định dạng file (chỉ cho phép hình ảnh)
      if (!file.type.startsWith("image/")) {
        alert("Vui lòng chọn file hình ảnh (JPG, PNG, GIF, etc.)");
        return;
      }

      // Kiểm tra dung lượng file, giới hạn 10MB
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        alert("Dung lượng file tối đa là 10MB.");
        return;
      }

      setSelectedFiles((prev) => ({
        ...prev,
        [type]: file,
      }));

      // Reset progress
      setUploadProgress((prev) => ({
        ...prev,
        [type]: 0,
      }));

      // ✅ Tạo URL xem trước ảnh
      const previewURL = URL.createObjectURL(file);
      setPreview((prev) => ({
        ...prev,
        [type]: previewURL,
      }));
    }
  };

  // Upload file lên S3 thực tế
  const uploadToS3 = async (file, type) => {
    const params = {
      Bucket: "sukien",
      Key: file.name,
      Body: file,
      ContentType: file.type,
    };

    try {
      // Simulate progress for UI
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += 20;
        setUploadProgress((prev) => ({
          ...prev,
          [type]: Math.min(progress, 90),
        }));
      }, 200);

      const command = new PutObjectCommand(params);
      await s3.send(command);

      // Complete progress
      clearInterval(progressInterval);
      setUploadProgress((prev) => ({
        ...prev,
        [type]: 100,
      }));
      await s3.send(command);
      // return `https://s3.hcm-1.cloud.cmctelecom.vn/sukien/${file.name}`;
      return encodeURI(`https://s3.hcm-1.cloud.cmctelecom.vn/sukien/${file.name}`);
    } catch (error) {
      console.error("Error uploading file:", error);
      setUploadProgress((prev) => ({
        ...prev,
        [type]: 0,
      }));
      throw new Error(`Lỗi upload ${type}: ${error.message}`);
    }
  };

  // Xử lý upload tất cả files
  const handleUploadFiles = async () => {
    const uploads = {};

    if (selectedFiles.background) {
      try {
        console.log("🖼️ Uploading background image...");
        uploads.background_image = await uploadToS3(selectedFiles.background, "background");
        console.log("✅ Background uploaded:", uploads.background_image);
      } catch (error) {
        throw new Error(`Lỗi upload background: ${error.message}`);
      }
    }

    if (selectedFiles.wheel) {
      try {
        console.log("🎡 Uploading wheel image...");
        uploads.wheel_image = await uploadToS3(selectedFiles.wheel, "wheel");
        console.log("✅ Wheel uploaded:", uploads.wheel_image);
      } catch (error) {
        throw new Error(`Lỗi upload wheel: ${error.message}`);
      }
    }

    // Sử dụng URL từ input nếu không có file upload
    if (!selectedFiles.background && formData.background_image) {
      uploads.background_image = formData.background_image;
    }

    if (!selectedFiles.wheel && formData.wheel_image) {
      uploads.wheel_image = formData.wheel_image;
    }

    return uploads;
  };

  // hiển thị ảnh mới upload
  // ✅ Hàm fetch lại dữ liệu mới nhất từ server
  const fetchData = async () => {
    try {
      const res = await fetch(`${httpss}/apis_v1/quaysomanage?location=${formData.location}`);
      if (!res.ok) throw new Error("Không thể tải lại dữ liệu sau khi cập nhật");
      const result = await res.json();

      if (result.status && result.data && result.data.length > 0) {
        const config = result.data[0];
        setFormData({
          location: config.location || "dot4_66x",
          background_image: config.background_image || "",
          wheel_image: config.wheel_image || "",
          description: config.description || "",
          is_active: config.is_active ?? true,
        });
        setPreview({
          background: config.background_image ? encodeURI(config.background_image) : null,
          wheel: config.wheel_image ? encodeURI(config.wheel_image) : null,
        });
      }
    } catch (error) {
      console.error("❌ Lỗi fetchData:", error);
    }
  };

  // hiển thị ảnh mới upload

  // Xử lý submit (Tạo mới)
  // const handleCreate = async () => {
  //   try {
  //     setIsLoading(true);

  //     // Upload files trước
  //     const uploadedUrls = await handleUploadFiles();

  //     // Tạo payload
  //     const payload = {
  //       ...formData,
  //       ...uploadedUrls,
  //     };

  //     // Gọi API tạo mới
  //     const response = await fetch(`${httpss}/apis_v1/quaysomanage/`, {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //       },
  //       body: JSON.stringify(payload),
  //     });

  //     if (!response.ok) {
  //       throw new Error(`HTTP error! status: ${response.status}`);
  //     }

  //     const result = await response.json();
  //     console.log("Tạo mới thành công:", result);
  //     alert("Tạo mới thành công!");

  //     // Reset form
  //     setFormData({
  //       location: "dot4_66x",
  //       background_image: "",
  //       wheel_image: "",
  //       description: "",
  //       is_active: true,
  //     });
  //     setSelectedFiles({ background: null, wheel: null });
  //     setUploadProgress({ background: 0, wheel: 0 });
  //   } catch (error) {
  //     console.error("Lỗi tạo mới:", error);
  //     alert(`Lỗi tạo mới: ${error.message}`);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };
const handleCreate = async () => {
  try {
    setIsLoading(true);

    // Upload files trước
    const uploadedUrls = await handleUploadFiles();

    // Tạo payload
    const payload = {
      ...formData,
      ...uploadedUrls,
    };

    // ✅ Kiểm tra location đã tồn tại chưa
    const checkRes = await fetch(`${httpss}/apis_v1/quaysomanage?location=${formData.location}`);
    const checkData = await checkRes.json();
    if (checkData.status && checkData.data.length > 0) {
      // Nếu tồn tại -> gọi PUT thay vì POST
      const updateRes = await fetch(`${httpss}/apis_v1/quaysomanage/`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!updateRes.ok) throw new Error(`HTTP error! status: ${updateRes.status}`);
      alert("Cập nhật thành công!");
      await fetchData();
      return;
    }

    // ✅ Nếu chưa tồn tại -> gọi POST tạo mới
    const response = await fetch(`${httpss}/apis_v1/quaysomanage/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log("Tạo mới thành công:", result);
    alert("Tạo mới thành công!");
    await fetchData();

  } catch (error) {
    console.error("Lỗi tạo mới:", error);
    alert(`Lỗi tạo mới: ${error.message}`);
  } finally {
    setIsLoading(false);
  }
};

  // Xử lý cập nhật
  // const handleUpdate = async () => {
  //   try {
  //     setIsLoading(true);

  //     // Upload files nếu có
  //     const uploadedUrls = await handleUploadFiles();

  //     // Tạo payload
  //     const payload = {
  //       ...formData,
  //       ...uploadedUrls,
  //     };

  //     // Gọi API cập nhật
  //     const response = await fetch(`${httpss}/apis_v1/quaysomanage/`, {
  //       method: "PUT",
  //       headers: {
  //         "Content-Type": "application/json",
  //       },
  //       body: JSON.stringify(payload),
  //     });

  //     if (!response.ok) {
  //       throw new Error(`HTTP error! status: ${response.status}`);
  //     }

  //     const result = await response.json();
  //     console.log("Cập nhật thành công:", result);
  //     alert("Cập nhật thành công!");
  //   } catch (error) {
  //     console.error("Lỗi cập nhật:", error);
  //     alert(`Lỗi cập nhật: ${error.message}`);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };
  const handleUpdate = async () => {
    try {
      setIsLoading(true);

      // Upload files nếu có
      const uploadedUrls = await handleUploadFiles();

      // Tạo payload
      const payload = {
        ...formData,
        ...uploadedUrls,
      };

      // Gọi API cập nhật
      const response = await fetch(`${httpss}/apis_v1/quaysomanage/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Cập nhật thành công:", result);
      alert("Cập nhật thành công!");

      // ✅ GỌI LẠI API để tải và hiển thị dữ liệu mới nhất sau khi cập nhật
      await fetchData(); // <--- thêm dòng này
    } catch (error) {
      console.error("Lỗi cập nhật:", error);
      alert(`Lỗi cập nhật: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 bg-gray-100">
      <div className="max-w-2xl p-6 mx-auto bg-white rounded-lg shadow-md">
        {/* <h1 className="mb-6 text-4xl font-bold text-center text-gray-800">
          🎰 Quản lý hình ảnh Quay số 🎰
        </h1>
   */}
        <h1 className="mb-6 text-4xl font-bold text-center text-blue-600 ">
          🎰 Quản lý hình ảnh Quay số 🎰
        </h1>
        <div className="space-y-6">
          {/* Location Select */}
          <div>
            <label className="block mb-2 font-medium text-gray-700 text-md">📍 Location</label>
            <select
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {locationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Background Image */}
          <div>
            <label className="block mb-2 font-medium text-gray-700 text-md">
              🖼️ Background Image
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, "background")}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            {/* xem trước ảnh và hiển thị ảnh cũ từ server start */}
            {preview.background && (
              <div className="mt-3">
                <p className="mb-1 text-sm text-gray-700">📸 Xem trước ảnh nền:</p>
                <img
                  src={preview.background}
                  alt="Background Preview"
                  className="object-cover w-full border border-gray-300 rounded-lg shadow-sm max-h-60"
                />
              </div>
            )}
            {/* xem trước ảnh và hiển thị ảnh cũ từ server end */}
            {uploadProgress.background > 0 && uploadProgress.background < 100 && (
              <div className="mt-2">
                <div className="h-2 bg-blue-200 rounded-full">
                  <div
                    className="h-2 transition-all duration-300 bg-blue-600 rounded-full"
                    style={{ width: `${uploadProgress.background}%` }}
                  ></div>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  Uploading background: {uploadProgress.background}%
                </p>
              </div>
            )}
            {selectedFiles.background && (
              <p className="mt-1 text-sm text-green-600">
                ✅ Đã chọn: {selectedFiles.background.name}
              </p>
            )}
          </div>

          {/* Wheel Image */}
          <div>
            <label className="block mb-2 font-medium text-gray-700 text-md">🎡 Wheel Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, "wheel")}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            {/* xem trước ảnh và hiển thị ảnh cũ từ server wheel start */}
            {preview.wheel && (
              <div className="mt-3">
                <p className="mb-1 text-sm text-gray-700">🎡 Xem trước ảnh bánh xe:</p>
                <img
                  src={encodeURI(preview.wheel)}
                  alt="Wheel Preview"
                  className="object-cover w-full border border-gray-300 rounded-lg shadow-sm max-h-60"
                />
              </div>
            )}
            {/* xem trước ảnh và hiển thị ảnh cũ từ server wheel end */}
            {uploadProgress.wheel > 0 && uploadProgress.wheel < 100 && (
              <div className="mt-2">
                <div className="h-2 bg-blue-200 rounded-full">
                  <div
                    className="h-2 transition-all duration-300 bg-blue-600 rounded-full"
                    style={{ width: `${uploadProgress.wheel}%` }}
                  ></div>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  Uploading wheel: {uploadProgress.wheel}%
                </p>
              </div>
            )}
            {selectedFiles.wheel && (
              <p className="mt-1 text-sm text-green-600">✅ Đã chọn: {selectedFiles.wheel.name}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block mb-2 font-medium text-gray-700 text-md">📝 Mô tả</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              placeholder="Nhập mô tả cho cấu hình này..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Is Active */}
          <div className="flex items-center">
            <input
              type="checkbox"
              name="is_active"
              checked={formData.is_active}
              onChange={handleInputChange}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label className="block ml-2 text-gray-700 text-md"> Kích hoạt cấu hình này</label>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              onClick={handleCreate}
              disabled={isLoading}
              className="flex-1 px-4 py-3 font-semibold text-white transition-colors bg-green-500 rounded-lg hover:bg-green-600 disabled:bg-gray-400"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 mr-2 border-2 border-white rounded-full animate-spin border-t-transparent"></div>
                  Đang xử lý...
                </div>
              ) : (
                "✨ Tạo mới"
              )}
            </button>

            <button
              onClick={handleUpdate}
              disabled={isLoading}
              className="flex-1 px-4 py-3 font-semibold text-white transition-colors bg-blue-500 rounded-lg hover:bg-blue-600 disabled:bg-gray-400"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 mr-2 border-2 border-white rounded-full animate-spin border-t-transparent"></div>
                  Đang xử lý...
                </div>
              ) : (
                "🔄 Cập nhật"
              )}
            </button>
          </div>
        </div>

        {/* Debug Info */}
        <div className="p-4 mt-8 rounded-lg bg-gray-50">
          <h3 className="mb-2 text-sm font-medium text-gray-700">🔍 Preview Data:</h3>
          <pre className="overflow-auto text-xs text-gray-600">
            {JSON.stringify(formData, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
