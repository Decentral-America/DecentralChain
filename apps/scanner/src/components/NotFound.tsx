import { Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useT } from '@/components/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface NotFoundProps {
  title?: string;
  description?: string;
}

export default function NotFound({ title, description }: NotFoundProps) {
  const t = useT();
  const navigate = useNavigate();
  return (
    <Card className="border-none shadow-lg">
      <CardContent className="flex flex-col items-center justify-center py-24 gap-6 text-center">
        <div className="text-8xl font-bold text-muted-foreground/20 select-none">404</div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">{title ?? t('uiNotFound')}</h2>
          <p className="text-muted-foreground max-w-md">{description ?? t('uiNotFoundText')}</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => navigate(-1)}>
            {t('uiGoBack')}
          </Button>
          <Button asChild>
            <Link to="/">
              <Search className="w-4 h-4 mr-2" />
              {t('dashboard')}
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
