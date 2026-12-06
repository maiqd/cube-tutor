import { useT } from '../../i18n'
import { tourStore, type TourId } from '../state/tourStore'

export function ReplayTourButton({ tour }: { tour: TourId }) {
  const t = useT()
  return (
    <button type="button" className="ct-toggle ct-replay" onClick={() => tourStore.getState().start(tour)}>
      {t('tour.replay')}
    </button>
  )
}
