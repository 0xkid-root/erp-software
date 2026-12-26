import { LoadingState } from '@/common/components/feedback'

export default function Loading() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <LoadingState label="Loading workspace…" />
    </div>
  )
}
