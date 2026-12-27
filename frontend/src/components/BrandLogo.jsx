import { APP_NAME } from '../config/brand';

/** The app logo (four squares) with the app name, as shown on the sign-in pages. */
export default function BrandLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid grid-cols-2 gap-[3px]" aria-hidden="true">
        <div className="w-4 h-4 rounded-sm bg-brand-600" />
        <div className="w-4 h-4 rounded-sm bg-brand-500" />
        <div className="w-4 h-4 rounded-sm bg-brand-500" />
        <div className="w-4 h-4 rounded-sm bg-brand-800" />
      </div>
      <span className="text-xl font-black text-brand-800 dark:text-brand-50 tracking-widest uppercase">
        {APP_NAME}
      </span>
    </div>
  );
}
