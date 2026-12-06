import { Link } from 'react-router-dom'
import { useT } from '../../i18n'

export function NotFound() {
  const t = useT()
  return (
    <section>
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.body')}</p>
      <p>
        <Link to="/">{t('notFound.home')}</Link>
      </p>
    </section>
  )
}
