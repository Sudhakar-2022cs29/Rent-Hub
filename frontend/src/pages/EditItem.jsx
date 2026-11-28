import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ItemForm from '../components/ItemForm';
import { fetchItemById, updateItem, removeItemImage, clearCurrentItem } from '../features/items/itemsSlice';

const EditItem = () => {
  const { id } = useParams();
  const [submitting, setSubmitting] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: item, currentStatus } = useSelector((state) => state.items);

  useEffect(() => {
    dispatch(fetchItemById(id));
    return () => dispatch(clearCurrentItem());
  }, [id, dispatch]);

  if (currentStatus === 'loading' || !item) {
    return <p className="text-center py-16 text-gray-500">Loading...</p>;
  }

  const initialValues = {
    title: item.title,
    description: item.description,
    category: item.category._id,
    subCategory: item.subCategory || '',
    pricePerDay: item.pricePerDay,
    securityDeposit: item.securityDeposit,
    location: item.location,
    condition: item.condition,
  };

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    const result = await dispatch(updateItem({ id, formData }));
    setSubmitting(false);

    if (updateItem.fulfilled.match(result)) {
      toast.success('Item updated');
      navigate(`/items/${id}`);
    } else {
      toast.error(result.payload || 'Failed to update item');
    }
  };

  const handleRemoveImage = async (publicId) => {
    const result = await dispatch(removeItemImage({ id, publicId }));
    if (removeItemImage.fulfilled.match(result)) {
      toast.success('Image removed');
    } else {
      toast.error(result.payload || 'Failed to remove image');
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit listing</h1>
      <ItemForm
        initialValues={initialValues}
        existingImages={item.images}
        onRemoveExistingImage={handleRemoveImage}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        submitting={submitting}
      />
    </div>
  );
};

export default EditItem;
