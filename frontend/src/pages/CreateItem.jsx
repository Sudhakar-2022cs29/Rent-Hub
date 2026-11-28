import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import ItemForm from '../components/ItemForm';
import { createItem } from '../features/items/itemsSlice';

const INITIAL_VALUES = {
  title: '',
  description: '',
  category: '',
  subCategory: '',
  pricePerDay: '',
  securityDeposit: '',
  location: '',
  condition: 'good',
};

const CreateItem = () => {
  const [submitting, setSubmitting] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    const result = await dispatch(createItem(formData));
    setSubmitting(false);

    if (createItem.fulfilled.match(result)) {
      toast.success('Item listed successfully');
      navigate(`/items/${result.payload._id}`);
    } else {
      toast.error(result.payload || 'Failed to list item');
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">List a new item</h1>
      <ItemForm initialValues={INITIAL_VALUES} onSubmit={handleSubmit} submitLabel="List item" submitting={submitting} />
    </div>
  );
};

export default CreateItem;
