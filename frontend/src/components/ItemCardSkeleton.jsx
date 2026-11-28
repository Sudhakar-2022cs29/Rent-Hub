const ItemCardSkeleton = () => (
  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse" aria-hidden="true">
    <div className="aspect-[4/3] bg-gray-100" />
    <div className="p-4 space-y-3">
      <div className="h-3 w-1/3 bg-gray-100 rounded" />
      <div className="h-4 w-4/5 bg-gray-200 rounded" />
      <div className="h-4 w-1/4 bg-gray-100 rounded" />
      <div className="h-6 w-1/2 bg-gray-200 rounded" />
    </div>
  </div>
);

export default ItemCardSkeleton;
