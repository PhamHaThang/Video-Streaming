export default function VideoCardSkeleton({ layout = 'grid' }) {
  if (layout === 'row') {
    return (
      <div className="flex gap-4 animate-pulse">
        <div className="w-44 md:w-60 aspect-video rounded-xl skeleton flex-shrink-0" />
        <div className="flex-1 py-1 space-y-2">
          <div className="h-4 skeleton rounded w-3/4" />
          <div className="h-3 skeleton rounded w-1/2" />
          <div className="flex items-center gap-2 mt-3">
            <div className="w-6 h-6 rounded-full skeleton" />
            <div className="h-3 skeleton rounded w-20" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-pulse">
      <div className="aspect-video rounded-xl skeleton" />
      <div className="mt-3 flex gap-3">
        <div className="w-9 h-9 rounded-full skeleton flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 skeleton rounded w-full" />
          <div className="h-3 skeleton rounded w-2/3" />
          <div className="h-3 skeleton rounded w-1/2" />
        </div>
      </div>
    </div>
  );
}
