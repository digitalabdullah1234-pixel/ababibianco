import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, ImagePlus, LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  getGetAdminMenuQueryKey,
  getGetAdminOffersQueryKey,
  getGetAdminSessionQueryKey,
  type MenuCategory,
  type MenuItem,
  type Offer,
  useAdminLogin,
  useAdminLogout,
  useCreateMenuItem,
  useCreateOffer,
  useDeleteOffer,
  useGetAdminMenu,
  useGetAdminOffers,
  useGetAdminSession,
  useUpdateMenuItem,
  useUpdateOffer,
} from '@workspace/api-client-react';
import { AllergenIcon } from '@/components/allergen-icon';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { siteUrl } from '@/lib/admin-host';
import { allergens, type Allergen } from '@/lib/allergens';
import { resolveMenuImage } from '@/lib/menu-images';
import { formatDay } from '@/lib/whatsapp';

const control = 'h-11 bg-card text-base md:text-base';
const statusOf = (error: unknown) => (error as { status?: number } | null)?.status;

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-[15px] font-medium">
      {label}
      <span className="mt-1.5 block font-normal">{children}</span>
      {hint && <span className="mt-1 block text-sm font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

function SwitchRow({ label, hint, name, defaultChecked }: { label: string; hint: string; name: string; defaultChecked: boolean }) {
  return (
    <label className="flex items-center justify-between gap-6 border-t border-border py-4">
      <span><span className="block text-[15px] font-medium">{label}</span><span className="block text-sm text-muted-foreground">{hint}</span></span>
      <Switch name={name} defaultChecked={defaultChecked} />
    </label>
  );
}

/** Phone photos are several megabytes, so they are made smaller before the upload. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const source = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await encode('image/webp');
  // Safari cannot write WebP and silently returns a large PNG instead.
  const photo = webp?.type === 'image/webp' ? webp : await encode('image/jpeg');
  if (!photo) throw new Error('The photo could not be read.');
  return photo;
}

function PhotoField({ path, onChange, onBusy }: { path: string | null; onChange: (path: string | null) => void; onBusy: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setState('busy');
    onBusy(true);
    try {
      const photo = await shrinkPhoto(file);
      const response = await fetch('/api/admin/images', { method: 'POST', headers: { 'Content-Type': photo.type }, body: photo });
      if (!response.ok) throw new Error('Upload failed');
      onChange(((await response.json()) as { path: string }).path);
      setState('idle');
    } catch {
      setState('failed');
    } finally {
      onBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  const image = resolveMenuImage(path);
  return (
    <div>
      <p className="text-[15px] font-medium">Photo</p>
      <div className="mt-1.5 flex items-center gap-4">
        <div className="flex h-28 w-36 shrink-0 items-center justify-center overflow-hidden border border-border bg-card text-muted-foreground">
          {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <ImagePlus size={26} strokeWidth={1.5} aria-hidden="true" />}
        </div>
        <div className="flex flex-col items-start gap-1">
          <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Photo file" data-testid="input-photo" onChange={(event) => void upload(event.currentTarget.files?.[0])} />
          <Button type="button" variant="outline" className="border-input h-11" disabled={state === 'busy'} onClick={() => input.current?.click()}>{state === 'busy' ? 'Uploading…' : image ? 'Change photo' : 'Choose photo'}</Button>
          {image && state !== 'busy' && <Button type="button" variant="ghost" className="h-11" onClick={() => onChange(null)}>Remove photo</Button>}
        </div>
      </div>
      {state === 'failed' && <p role="alert" className="mt-2 text-sm text-destructive">The photo did not upload. Use a JPG or PNG and try again.</p>}
    </div>
  );
}

function EditSheet({ title, description, pending, onClose, onSubmit, children }: { title: string; description: string; pending: boolean; onClose: () => void; onSubmit: (form: FormData) => void; children: ReactNode }) {
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-border px-5 py-5 text-left sm:px-7">
          <SheetTitle className="font-display text-2xl">{title}</SheetTitle>
          <SheetDescription className="text-[15px]">{description}</SheetDescription>
        </SheetHeader>
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); onSubmit(new FormData(event.currentTarget)); }}>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
          <div className="flex gap-3 border-t border-border px-5 py-4 sm:px-7">
            <Button type="submit" className="h-12 flex-1 text-base" disabled={pending} data-testid="button-save">{pending ? 'Please wait…' : 'Save'}</Button>
            <Button type="button" variant="outline" className="border-input h-12 px-6 text-base" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();
const wholeNumber = (form: FormData, name: string) => text(form, name) === '' ? null : Number(text(form, name));

/** Saves, refreshes the lists, and says what happened. A session that ran out leads back to the sign-in. */
function useSave() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return (done: string, after?: () => void) => ({
    onSuccess: () => {
      void queryClient.invalidateQueries();
      toast({ title: done });
      after?.();
    },
    onError: (error: unknown) => {
      if (statusOf(error) === 401) void queryClient.invalidateQueries({ queryKey: getGetAdminSessionQueryKey() });
      toast({ variant: 'destructive', title: 'Not saved', description: statusOf(error) === 400 ? 'Check the details and dates, then try again.' : 'Check your connection and try again.' });
    },
  });
}

function offerStatus(offer: Offer): { label: string; live: boolean } {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
  if (!offer.active) return { label: 'Hidden', live: false };
  if (offer.endsOn && offer.endsOn < today) return { label: `Ended ${formatDay(offer.endsOn, 'en', false)}`, live: false };
  if (offer.startsOn && offer.startsOn > today) return { label: `Starts ${formatDay(offer.startsOn, 'en', false)}`, live: false };
  return { label: offer.endsOn ? `On the site until ${formatDay(offer.endsOn, 'en', false)}` : 'On the site', live: true };
}

function OfferForm({ offer, onClose }: { offer: Offer | null; onClose: () => void }) {
  const create = useCreateOffer();
  const update = useUpdateOffer();
  const save = useSave();
  const [imagePath, setImagePath] = useState(offer?.imagePath ?? null);
  const [uploading, setUploading] = useState(false);
  const submit = (form: FormData) => {
    const data = {
      titleEn: text(form, 'titleEn'), titleAr: text(form, 'titleAr'), detailsEn: text(form, 'detailsEn'), detailsAr: text(form, 'detailsAr'),
      price: wholeNumber(form, 'price'), imagePath, startsOn: text(form, 'startsOn') || null, endsOn: text(form, 'endsOn') || null, active: form.has('active'),
    };
    if (offer) update.mutate({ offerId: offer.id, data }, save('Offer saved', onClose));
    else create.mutate({ data }, save('Offer added', onClose));
  };
  return (
    <EditSheet title={offer ? 'Edit offer' : 'New offer'} description="Customers see it on the site as soon as you save." pending={create.isPending || update.isPending || uploading} onClose={onClose} onSubmit={submit}>
      <PhotoField path={imagePath} onChange={setImagePath} onBusy={setUploading} />
      <Field label="Name in English"><Input name="titleEn" className={control} maxLength={120} required defaultValue={offer?.titleEn} placeholder="Lunch for two" /></Field>
      <Field label="Name in Arabic"><Input name="titleAr" className={control} maxLength={120} required dir="rtl" defaultValue={offer?.titleAr} placeholder="غداء لشخصين" /></Field>
      <Field label="Price in SAR" hint="Leave empty if the offer has no single price."><Input name="price" className={control} type="number" min={1} max={100000} step={1} inputMode="numeric" defaultValue={offer?.price ?? ''} /></Field>
      <Field label="Details in English" hint="What is included, and any conditions."><Textarea name="detailsEn" className="min-h-24 bg-card text-base md:text-base" maxLength={600} defaultValue={offer?.detailsEn} /></Field>
      <Field label="Details in Arabic"><Textarea name="detailsAr" className="min-h-24 bg-card text-base md:text-base" maxLength={600} dir="rtl" defaultValue={offer?.detailsAr} /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First day" hint="Empty: starts now."><Input name="startsOn" type="date" className={control} defaultValue={offer?.startsOn ?? ''} /></Field>
        <Field label="Last day" hint="Empty: runs until you hide it."><Input name="endsOn" type="date" className={control} defaultValue={offer?.endsOn ?? ''} /></Field>
      </div>
      <SwitchRow label="Show on the site" hint="Turn off to keep the offer without showing it." name="active" defaultChecked={offer?.active ?? true} />
    </EditSheet>
  );
}

function Thumb({ path }: { path: string | null }) {
  const image = resolveMenuImage(path);
  return <span className="h-16 w-16 shrink-0 overflow-hidden bg-muted sm:h-20 sm:w-20">{image && <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />}</span>;
}

function LoadProblem({ onRetry }: { onRetry: () => void }) {
  return <div role="alert" className="border border-border bg-card p-6"><p className="text-base">This list did not load.</p><Button className="mt-4 h-11" onClick={onRetry}>Try again</Button></div>;
}

function OffersTab() {
  const offersQuery = useGetAdminOffers({ query: { queryKey: getGetAdminOffersQueryKey() } });
  const remove = useDeleteOffer();
  const save = useSave();
  const [editing, setEditing] = useState<Offer | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Offer | null>(null);
  const offers = offersQuery.data?.offers;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 pt-8">
        <h1 className="font-display text-4xl">Offers</h1>
        <Button className="h-12 px-6 text-base" onClick={() => setEditing('new')} data-testid="button-new-offer"><Plus /> New offer</Button>
      </div>
      {offersQuery.isError ? <LoadProblem onRetry={() => void offersQuery.refetch()} /> : !offers ? <p className="text-muted-foreground">Loading…</p> : !offers.length ? (
        <div className="border border-dashed border-border bg-card p-8 sm:p-10"><p className="font-display text-2xl">No offers yet</p><p className="mt-2 max-w-[52ch] text-base text-muted-foreground">The site says “Offers will come soon”. Add one and it takes that place at once.</p></div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {offers.map((offer) => {
            const status = offerStatus(offer);
            return (
              <li key={offer.id} data-testid={`admin-offer-${offer.id}`} className="flex flex-wrap items-center gap-4 py-4 sm:flex-nowrap">
                <Thumb path={offer.imagePath} />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-semibold leading-snug">{offer.titleEn}</p>
                  <p className="text-[15px] text-muted-foreground">{offer.price !== null && `${offer.price} SAR, `}<span className={status.live ? 'font-medium text-[#3f6212]' : ''}>{status.label}</span></p>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <Button variant="outline" className="border-input h-11 flex-1 sm:flex-none" onClick={() => setEditing(offer)}><Pencil /> Edit</Button>
                  <Button variant="outline" className="border-input h-11 w-11" aria-label={`Delete ${offer.titleEn}`} onClick={() => setDeleting(offer)}><Trash2 /></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <OfferForm offer={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete “{deleting?.titleEn}”?</AlertDialogTitle><AlertDialogDescription className="text-base">It leaves the site and cannot be brought back. To use it again later, hide it instead.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="h-11">Keep offer</AlertDialogCancel><AlertDialogAction className="h-11" onClick={() => deleting && remove.mutate({ offerId: deleting.id }, save('Offer deleted'))}>Delete offer</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function AllergenField({ value, onChange }: { value: Allergen[] | null; onChange: (value: Allergen[] | null) => void }) {
  const toggle = (key: Allergen) => {
    const next = value?.includes(key) ? value.filter((other) => other !== key) : [...(value ?? []), key];
    onChange(next.length ? next : null);
  };
  const none = value?.length === 0;
  return (
    <fieldset>
      <legend className="text-[15px] font-medium">Allergens</legend>
      <p className="mt-1 text-sm text-muted-foreground">Choose everything the recipe contains. Ask the chef if you are not sure.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(Object.keys(allergens) as Allergen[]).map((key) => {
          const chosen = Boolean(value?.includes(key));
          return <button type="button" key={key} aria-pressed={chosen} onClick={() => toggle(key)} data-testid={`button-allergen-${key}`} className={`flex min-h-12 items-center gap-2.5 border px-3 text-left text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${chosen ? 'border-[#530f0c] bg-[#530f0c] text-[#fff2df]' : 'border-input bg-card hover:border-[#530f0c]'}`}><AllergenIcon name={key} className="h-7 w-7 shrink-0" />{allergens[key].en}</button>;
        })}
      </div>
      <label className="mt-3 flex min-h-11 items-center gap-3 text-[15px]"><input type="checkbox" checked={none} onChange={() => onChange(none ? null : [])} data-testid="checkbox-no-allergens" className="h-5 w-5 accent-[#530f0c]" />The chef confirmed it has none of these</label>
      <p role="status" className="mt-1 text-sm text-muted-foreground">{value === null ? 'Customers will see: “Ask our team about allergens”.' : none ? 'Customers will see no allergen line on this dish.' : `Customers will see: Contains ${(Object.keys(allergens) as Allergen[]).filter((key) => value.includes(key)).map((key) => allergens[key].en).join(', ')}.`}</p>
    </fieldset>
  );
}

const itemInput = ({ id: _id, sortOrder: _sortOrder, ...data }: MenuItem) => data;

function DishForm({ item, categories, onClose }: { item: MenuItem | null; categories: MenuCategory[]; onClose: () => void }) {
  const create = useCreateMenuItem();
  const update = useUpdateMenuItem();
  const save = useSave();
  const [imagePath, setImagePath] = useState(item?.imagePath ?? null);
  const [contains, setContains] = useState<Allergen[] | null>(item?.allergens ?? null);
  const [uploading, setUploading] = useState(false);
  const submit = (form: FormData) => {
    const data = {
      categoryId: text(form, 'categoryId'), nameEn: text(form, 'nameEn'), nameAr: text(form, 'nameAr'), descriptionEn: text(form, 'descriptionEn'), descriptionAr: text(form, 'descriptionAr'),
      price: Number(text(form, 'price')), calories: wholeNumber(form, 'calories'), imagePath, featured: form.has('featured'), available: form.has('available'), allergens: contains,
    };
    if (item) update.mutate({ itemId: item.id, data }, save('Dish saved', onClose));
    else create.mutate({ data }, save('Dish added', onClose));
  };
  return (
    <EditSheet title={item ? 'Edit dish' : 'New dish'} description="Customers see it on the menu as soon as you save." pending={create.isPending || update.isPending || uploading} onClose={onClose} onSubmit={submit}>
      <PhotoField path={imagePath} onChange={setImagePath} onBusy={setUploading} />
      <Field label="Name in English"><Input name="nameEn" className={control} maxLength={120} required defaultValue={item?.nameEn} /></Field>
      <Field label="Name in Arabic"><Input name="nameAr" className={control} maxLength={120} required dir="rtl" defaultValue={item?.nameAr} /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Price in SAR"><Input name="price" className={control} type="number" min={1} max={100000} step={1} inputMode="numeric" required defaultValue={item?.price ?? ''} /></Field>
        <Field label="Calories" hint="Optional"><Input name="calories" className={control} type="number" min={0} max={20000} step={1} inputMode="numeric" defaultValue={item?.calories ?? ''} /></Field>
      </div>
      <Field label="Section"><select name="categoryId" defaultValue={item?.categoryId ?? categories[0]?.id} className="h-11 w-full rounded-md border border-input bg-card px-3 text-base">{categories.map((category) => <option key={category.id} value={category.id}>{category.titleEn}</option>)}</select></Field>
      <Field label="Description in English"><Textarea name="descriptionEn" className="min-h-24 bg-card text-base md:text-base" maxLength={600} defaultValue={item?.descriptionEn} /></Field>
      <Field label="Description in Arabic"><Textarea name="descriptionAr" className="min-h-24 bg-card text-base md:text-base" maxLength={600} dir="rtl" defaultValue={item?.descriptionAr} /></Field>
      <AllergenField value={contains} onChange={setContains} />
      <div>
        <SwitchRow label="On the menu" hint="Turn off when the dish is sold out or removed." name="available" defaultChecked={item?.available ?? true} />
        <SwitchRow label="Featured" hint="Can appear in the moving gallery at the top, which shows the first six." name="featured" defaultChecked={item?.featured ?? false} />
      </div>
    </EditSheet>
  );
}

function MenuTab() {
  const menuQuery = useGetAdminMenu({ query: { queryKey: getGetAdminMenuQueryKey() } });
  const update = useUpdateMenuItem();
  const save = useSave();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<MenuItem | 'new' | null>(null);
  const categories = menuQuery.data?.categories;
  const needle = search.trim().toLowerCase();
  const groups = categories?.map((category) => ({ ...category, items: category.items.filter((item) => `${item.nameEn} ${item.nameAr}`.toLowerCase().includes(needle)) })).filter((category) => category.items.length);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 pt-8">
        <h1 className="font-display text-4xl">Menu</h1>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <Input type="search" aria-label="Find a dish" placeholder="Find a dish" className="h-12 flex-1 bg-card text-base sm:w-64 md:text-base" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
          <Button className="h-12 px-6 text-base" disabled={!categories} onClick={() => setEditing('new')} data-testid="button-new-dish"><Plus /> New dish</Button>
        </div>
      </div>
      {menuQuery.isError ? <LoadProblem onRetry={() => void menuQuery.refetch()} /> : !groups ? <p className="text-muted-foreground">Loading…</p> : !groups.length ? <p className="text-base text-muted-foreground">No dish matches “{search}”.</p> : groups.map((category) => (
        <section key={category.id} className="mb-10">
          <h2 className="border-b border-foreground/60 pb-2 font-display text-2xl">{category.titleEn}</h2>
          <ul className="divide-y divide-border">
            {category.items.map((item) => (
              <li key={item.id} data-testid={`admin-dish-${item.id}`} className="flex items-center gap-3 py-3 sm:gap-4">
                <Thumb path={item.imagePath} />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-snug sm:text-lg">{item.nameEn}</p>
                  <p className="text-[15px] tabular-nums text-muted-foreground">{item.price} SAR{!item.available && ', hidden'}</p>
                </div>
                <Switch aria-label={`${item.nameEn} on the menu`} checked={item.available} disabled={update.isPending} onCheckedChange={(available) => update.mutate({ itemId: item.id, data: { ...itemInput(item), available } }, save(available ? `${item.nameEn} is on the menu` : `${item.nameEn} is hidden`))} />
                <Button variant="outline" className="border-input h-11 w-11 sm:w-auto" aria-label={`Edit ${item.nameEn}`} onClick={() => setEditing(item)}><Pencil /> <span className="hidden sm:inline">Edit</span></Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {editing && categories && <DishForm item={editing === 'new' ? null : editing} categories={categories} onClose={() => setEditing(null)} />}
    </>
  );
}

function SignIn({ configured }: { configured: boolean }) {
  const queryClient = useQueryClient();
  const login = useAdminLogin();
  const status = statusOf(login.error);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#530f0c] px-5 py-10">
      <form className="w-full max-w-sm bg-background p-7 text-foreground sm:p-9" onSubmit={(event) => {
        event.preventDefault();
        login.mutate({ data: { password: String(new FormData(event.currentTarget).get('password')) } }, { onSuccess: (session) => queryClient.setQueryData(getGetAdminSessionQueryKey(), session) });
      }}>
        <img src="/bianco-logo-transparent.png" alt="Bianco" className="h-12 w-auto brightness-0" />
        <h1 className="mt-6 font-display text-3xl">Restaurant admin</h1>
        {configured ? (
          <>
            <div className="mt-6"><Field label="Password"><Input name="password" type="password" autoComplete="current-password" required autoFocus className={control} data-testid="input-admin-password" /></Field></div>
            {login.isError && <p role="alert" className="mt-3 text-[15px] text-destructive">{status === 401 ? 'That password is not right.' : status === 429 ? 'Too many tries. Wait 15 minutes and try again.' : 'Could not sign in. Check your connection and try again.'}</p>}
            <Button type="submit" className="mt-6 h-12 w-full text-base" disabled={login.isPending} data-testid="button-admin-login">{login.isPending ? 'Signing in…' : 'Sign in'}</Button>
          </>
        ) : <p className="mt-4 text-base leading-relaxed">The admin is off. Set <code>ADMIN_PASSWORD</code> (12 characters or more) on the server, then restart it.</p>}
      </form>
    </main>
  );
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const session = useGetAdminSession({ query: { queryKey: getGetAdminSessionQueryKey() } });
  const logout = useAdminLogout();
  useEffect(() => {
    document.title = 'Bianco admin';
    // Dialogs open outside this page's root, so the page background is set on the body.
    document.body.style.background = 'hsl(var(--background))';
    return () => { document.body.style.background = ''; };
  }, []);

  if (session.isLoading) return null;
  if (!session.data) return <main className="mx-auto max-w-xl p-6"><LoadProblem onRetry={() => void session.refetch()} /></main>;
  if (!session.data.signedIn) return <SignIn configured={session.data.configured} />;
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-[#530f0c] text-[#fff2df]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5">
          <img src="/bianco-logo-transparent.png" alt="Bianco" className="h-9 w-auto brightness-0 invert" />
          <div className="flex items-center gap-1">
            <a href={siteUrl} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1.5 px-3 text-[15px] hover:underline">View site <ArrowUpRight size={16} aria-hidden="true" /></a>
            <button type="button" onClick={() => logout.mutate(undefined, { onSuccess: () => queryClient.removeQueries(), onSettled: () => void session.refetch() })} data-testid="button-admin-logout" className="flex min-h-11 items-center gap-1.5 px-3 text-[15px] hover:underline"><LogOut size={16} aria-hidden="true" /> Sign out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-6">
        <Tabs defaultValue="offers">
          <TabsList className="h-12 text-foreground"><TabsTrigger value="offers" className="h-10 px-6 text-base">Offers</TabsTrigger><TabsTrigger value="menu" className="h-10 px-6 text-base">Menu</TabsTrigger></TabsList>
          <TabsContent value="offers"><OffersTab /></TabsContent>
          <TabsContent value="menu"><MenuTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
