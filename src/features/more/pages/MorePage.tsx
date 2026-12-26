import { Link } from 'react-router'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { NavIcon } from '@/components/navigation/NavIcons'
import { MORE_NAV } from '@/shared/constants/navigation'

export function MorePage() {
  return (
    <div>
      <PageHeader
        title="More"
        description="Analytics, notes, help, and settings."
      />
      <div className="grid gap-3">
        {MORE_NAV.map((item) => (
          <Link key={item.to} to={item.to} className="block">
            <Card className="flex min-h-14 items-center gap-3">
              <NavIcon name={item.icon} />
              <span className="font-medium">{item.label}</span>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
