import { MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useDispatch, useSelector } from 'react-redux';
import { generateListingDescription } from '../features/ai/aiSlice';
import { fetchCategories } from '../features/categories/categoriesSlice';

const CONDITIONS = ['new', 'like-new', 'good', 'fair'];

// Shared by CreateItem and EditItem — builds the multipart FormData payload
// the backend's multer/Cloudinary route expects.
const ItemForm = ({ initialValues, existingImages = [], onRemoveExistingImage, onSubmit, submitLabel, submitting }) => {
  const [form, setForm] = useState(initialValues);
  const [files, setFiles] = useState([]);
  const [coords, setCoords] = useState(initialValues.coords || null);
  const [locating, setLocating] = useState(false);
  const dispatch = useDispatch();
  const { items: categories } = useSelector((state) => state.categories);
  const { draft, draftStatus, draftError } = useSelector((state) => state.ai);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const canGenerate = Boolean(form.title && form.category && form.location && form.pricePerDay);

  const handleGenerate = async () => {
    const categoryName = categories.find((cat) => cat._id === form.category)?.name || form.category;
    const result = await dispatch(
      generateListingDescription({
        name: form.title,
        category: categoryName,
        condition: form.condition,
        specs: form.subCategory,
        pricePerDay: form.pricePerDay,
        location: form.location,
      })
    );

    if (generateListingDescription.fulfilled.match(result)) {
      setForm((prev) => ({
        ...prev,
        title: result.payload.title,
        description: result.payload.description,
        subCategory: result.payload.suggestedTags?.[0] || prev.subCategory,
      }));
      toast.success('AI draft ready — review it before saving');
    } else {
      toast.error(result.payload || 'Could not generate a draft');
    }
  };

  // Live thumbnails for newly picked files, before they've actually uploaded.
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => {
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [previews]);

  const handleFilesChange = (e) => {
    const picked = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...picked].slice(0, 6));
    e.target.value = ''; // allow picking the same file again after removing it
  };

  const handleRemoveFile = (index) => setFiles((prev) => prev.filter((_, i) => i !== index));

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocating(false);
      },
      () => {
        alert('Could not get your location. Check browser location permissions.');
        setLocating(false);
      }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    if (coords) {
      formData.append('lat', coords.lat);
      formData.append('lng', coords.lng);
    }
    files.forEach((file) => formData.append('images', file));
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-100 space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-md bg-brand-50 border border-brand-100 p-3">
        <p className="text-xs text-gray-600">
          Generate a draft from the basics below, then edit everything before saving.
        </p>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!canGenerate || draftStatus === 'loading'}
          className="shrink-0 px-3 py-1.5 rounded-md bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-medium"
        >
          {draftStatus === 'loading' ? 'Generating...' : 'Generate with AI'}
        </button>
      </div>

      {draftError && <p className="text-sm text-red-600">{draftError}</p>}

      {draft?.highlights?.length > 0 && (
        <div className="rounded-md border border-gray-200 p-3">
          <p className="text-xs font-semibold text-gray-700 mb-1">Suggested highlights</p>
          <ul className="list-disc list-inside text-sm text-gray-600 space-y-0.5">
            {draft.highlights.map((highlight, index) => (
              <li key={`${highlight}-${index}`}>{highlight}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <label className="block text-sm text-gray-600 mb-1">Title</label>
        <input
          type="text"
          name="title"
          required
          value={form.title}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-600 mb-1">Description</label>
        <textarea
          name="description"
          required
          rows={4}
          value={form.description}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Category</label>
          <select
            name="category"
            required
            value={form.category}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="" disabled>
              Select...
            </option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.icon} {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Sub-category</label>
          <input
            type="text"
            name="subCategory"
            value={form.subCategory}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Price per day (₹)</label>
          <input
            type="number"
            name="pricePerDay"
            min="0"
            required
            value={form.pricePerDay}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Security deposit (₹)</label>
          <input
            type="number"
            name="securityDeposit"
            min="0"
            value={form.securityDeposit}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Location</label>
          <input
            type="text"
            name="location"
            required
            value={form.location}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="text-xs text-brand-600 hover:underline mt-1 disabled:opacity-50"
          >
            <MapPin size={13} className="inline -mt-0.5 mr-1" />
            {locating ? 'Detecting...' : coords ? 'Location set — update?' : 'Use my current location'}
          </button>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Condition</label>
          <select
            name="condition"
            value={form.condition}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {existingImages.length > 0 && (
        <div>
          <label className="block text-sm text-gray-600 mb-2">Current images</label>
          <div className="flex flex-wrap gap-2">
            {existingImages.map((img) => (
              <div key={img.publicId} className="relative w-20 h-20">
                <img src={img.url} alt="" className="w-full h-full object-cover rounded-md" />
                <button
                  type="button"
                  onClick={() => onRemoveExistingImage(img.publicId)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs leading-5"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm text-gray-600 mb-1">Add images (up to 6)</label>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={files.length >= 6}
          onChange={handleFilesChange}
          className="w-full text-sm disabled:opacity-50"
        />

        {previews.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {previews.map((url, index) => (
              <div key={url} className="relative w-20 h-20">
                <img src={url} alt="" className="w-full h-full object-cover rounded-md" />
                <button
                  type="button"
                  onClick={() => handleRemoveFile(index)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs leading-5"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white py-2 rounded-md font-medium"
      >
        {submitting ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
};

export default ItemForm;
