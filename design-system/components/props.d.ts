/* Modern Light Design System — component types (documentation, not type-checked). */

// Button
/**
 * The single action control. Every variant is 4px radius, 10px 16px padding, 14/500 label.
 * @startingPoint section="Actions" subtitle="Primary, secondary, tertiary and inverse buttons" viewport="700x320"
 */
export interface ButtonProps {
  /** primary = charcoal fill; secondary = ink outline; tertiary = 8% ink wash; *-inverse for dark bands. */
  variant?: 'primary' | 'secondary' | 'tertiary' | 'primary-inverse' | 'secondary-inverse';
  /** Render as an anchor. */
  href?: string;
  disabled?: boolean;
  /** Raise vertical padding to 14px (45px tall) for touch targets. */
  touch?: boolean;
  /** Lucide icon name before the label. */
  iconLeft?: string;
  /** Lucide icon name after the label. */
  iconRight?: string;
  fullWidth?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: (e: any) => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Button(props: ButtonProps): JSX.Element;

// InlineLink
export interface InlineLinkProps {
  href?: string;
  /** White link for forest / deep bands. */
  inverse?: boolean;
  /** Trailing arrow, for standalone "Learn more" links. */
  arrow?: boolean;
  onClick?: (e: any) => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function InlineLink(props: InlineLinkProps): JSX.Element;

// ChannelColumn
export interface ChannelColumnProps {
  /** Thin outline Lucide icon. */
  icon?: string;
  title?: React.ReactNode;
  body?: React.ReactNode;
  /** Usually <InlineLink />. */
  link?: React.ReactNode;
  /** 2px divider rule on the left. Turn off for the first column and when stacked. */
  divider?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function ChannelColumn(props: ChannelColumnProps): JSX.Element;

// ContentCard
/**
 * Corporate-index workhorse card: white, 15px radius, 32px padding, optional half-width media.
 * @startingPoint section="Cards" subtitle="Index content card with stat panel and media" viewport="900x380"
 */
export interface ContentCardProps {
  title?: React.ReactNode;
  body?: React.ReactNode;
  /** Usually a primary Button. */
  action?: React.ReactNode;
  /** Half-width media, usually <MediaFrame radius="xl" />. */
  media?: React.ReactNode;
  mediaSide?: 'left' | 'right';
  /** Extra content between body and action, e.g. a StatPanel. */
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function ContentCard(props: ContentCardProps): JSX.Element;

// NavTile
export interface NavTileProps {
  label: string;
  /** Lucide icon name. */
  icon?: string;
  href?: string;
  active?: boolean;
  onClick?: (e: any) => void;
  style?: React.CSSProperties;
}
export declare function NavTile(props: NavTileProps): JSX.Element;

// ProductCard
/**
 * Product-page card: 8px radius, 24px padding. White on tinted bands, warm on white bands.
 * @startingPoint section="Cards" subtitle="Product card grid" viewport="900x360"
 */
export interface ProductCardProps {
  /** white on a tinted band; warm when the card sits on a white band. */
  tone?: 'white' | 'warm';
  /** Top media, usually <MediaFrame />. */
  media?: React.ReactNode;
  title?: React.ReactNode;
  body?: React.ReactNode;
  /** Trailing link, usually <InlineLink arrow />. */
  link?: React.ReactNode;
  children?: React.ReactNode;
  onClick?: () => void;
  style?: React.CSSProperties;
}
export declare function ProductCard(props: ProductCardProps): JSX.Element;

// StatPanel
export interface StatItem { figure?: string; text: string; }
export interface StatPanelProps {
  /** Bulleted figures; strings or {figure, text}. */
  items?: Array<string | StatItem>;
  style?: React.CSSProperties;
}
export declare function StatPanel(props: StatPanelProps): JSX.Element;

// TextInput
/**
 * Single-line field: 6px radius, 1px field-border, 12px 18px padding (48px left with an icon).
 * @startingPoint section="Forms" subtitle="Text field with label, icon, hint and error" viewport="700x300"
 */
export interface TextInputProps {
  label?: string;
  /** Lucide icon name inset at left (e.g. "search"). */
  icon?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (e: any) => void;
  type?: string;
  /** Error message; turns the border and message error-red. */
  error?: string;
  hint?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  style?: React.CSSProperties;
  inputStyle?: React.CSSProperties;
}
export declare function TextInput(props: TextInputProps): JSX.Element;

// Icon
export interface IconProps {
  /** Lucide icon name, kebab-case (e.g. "search", "arrow-right"). */
  name: string;
  /** Pixel size. Default 20. */
  size?: number;
  /** Any CSS colour. Default currentColor. */
  color?: string;
  /** Accessible label; omit for decorative icons. */
  label?: string;
  style?: React.CSSProperties;
}
export declare function Icon(props: IconProps): JSX.Element;

// MediaFrame
export interface MediaFrameProps {
  /** Image URL. When omitted, a neutral placeholder is shown. */
  src?: string;
  alt?: string;
  /** CSS aspect-ratio. Default "16 / 9". */
  ratio?: string;
  /** "md" inside product-page cards (default), "xl" inside index content cards, "none" for full-band imagery. */
  radius?: 'none' | 'md' | 'xl';
  /** Overlay the circular play control. */
  video?: boolean;
  onPlay?: () => void;
  /** Placeholder caption when no src. */
  placeholder?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function MediaFrame(props: MediaFrameProps): JSX.Element;

// PlayButton
export interface PlayButtonProps {
  /** Accessible label. Default "Play video". */
  label?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}
export declare function PlayButton(props: PlayButtonProps): JSX.Element;

// Footer
export interface FooterLink { label: string; href?: string; }
export interface FooterProps {
  /** Fine-print links, strings or {label, href}. */
  links?: Array<string | FooterLink>;
  /** Lucide icon names for social links. */
  social?: string[];
  copyright?: string;
  style?: React.CSSProperties;
}
export declare function Footer(props: FooterProps): JSX.Element;

// Masthead
/**
 * 85px white header: menu, wordmark, wide search field, three utility icons.
 * @startingPoint section="Navigation" subtitle="Site masthead with search" viewport="1280x120"
 */
export interface MastheadAction { icon: string; label: string; onClick?: () => void; }
export interface MastheadProps {
  brand?: string;
  brandHref?: string;
  onMenu?: () => void;
  /** Show the search field. Default true. */
  search?: boolean;
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
  /** Utility icon buttons at right. Default account / country / contact. */
  actions?: MastheadAction[];
  style?: React.CSSProperties;
}
export declare function Masthead(props: MastheadProps): JSX.Element;

// SubNav
/**
 * 64px full-bleed product sub-navigation. Dark: ink-deep with gold 67×5 active bar. Light: white with ink bar.
 * @startingPoint section="Navigation" subtitle="Product sub-navigation, dark and light" viewport="1280x160"
 */
export interface SubNavItem { id: string; label: string; }
export interface SubNavProps {
  /** Product name at the left. */
  title?: string;
  items?: SubNavItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  tone?: 'dark' | 'light';
  sticky?: boolean;
  /** Optional trailing element, usually a primary-inverse Button. */
  action?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function SubNav(props: SubNavProps): JSX.Element;

// Wordmark
export interface WordmarkProps {
  /** Brand name. Default "Modern Light". No logo file exists; the name is set in type. */
  children?: React.ReactNode;
  href?: string;
  /** Font size in px. Default 24 (heading-lg). */
  size?: number;
  style?: React.CSSProperties;
}
export declare function Wordmark(props: WordmarkProps): JSX.Element;

// AuthCard
/**
 * Sign-in card: hairline-bordered 8px card, serif title, two fields, full-width primary.
 * @startingPoint section="Patterns" subtitle="Sign-in form card" viewport="700x520"
 */
export interface AuthCardProps {
  title?: string;
  subtitle?: string;
  submitLabel?: string;
  /** Shown under the password field. */
  error?: string;
  onSubmit?: (values: { email: string; password: string }) => void;
  footer?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function AuthCard(props: AuthCardProps): JSX.Element;

// CartSummary
export interface CartItem { label: string; detail?: string; amount: string; }
export interface CartSummaryProps {
  title?: string;
  items?: CartItem[];
  totalLabel?: string;
  total?: string;
  cta?: string;
  onCheckout?: () => void;
  style?: React.CSSProperties;
}
export declare function CartSummary(props: CartSummaryProps): JSX.Element;

// DataTable
/**
 * Data table: canvas-tint caption header, 16px body rows divided by hairlines, 12px 16px cells.
 * @startingPoint section="Patterns" subtitle="Data table" viewport="900x300"
 */
export interface DataTableColumn { key: string; label: string; align?: 'left' | 'right' | 'center'; render?: (row: any) => React.ReactNode; }
export interface DataTableProps {
  columns?: DataTableColumn[];
  rows?: Array<Record<string, any>>;
  onRowClick?: (row: any) => void;
  style?: React.CSSProperties;
}
export declare function DataTable(props: DataTableProps): JSX.Element;

// EmptyState
export interface EmptyStateProps {
  /** Lucide icon name. */
  icon?: string;
  title?: React.ReactNode;
  body?: React.ReactNode;
  action?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function EmptyState(props: EmptyStateProps): JSX.Element;

// Modal
export interface ModalProps {
  open?: boolean;
  title?: React.ReactNode;
  children?: React.ReactNode;
  /** Buttons, right-aligned: tertiary/secondary then primary. */
  actions?: React.ReactNode;
  onClose?: () => void;
  width?: number;
  /** Render the card only, without the fixed scrim (for docs and previews). */
  inline?: boolean;
  style?: React.CSSProperties;
}
export declare function Modal(props: ModalProps): JSX.Element;

// PricingTier
/**
 * Pricing tier card. Default: hairline border + secondary CTA. Featured: charcoal fill + inverse CTA.
 * @startingPoint section="Patterns" subtitle="Pricing tiers, default and featured" viewport="900x460"
 */
export interface PricingTierProps {
  name: string;
  price: string;
  period?: string;
  description?: string;
  features?: string[];
  cta?: string;
  onSelect?: () => void;
  /** Polarity-flip to the action charcoal. */
  featured?: boolean;
  style?: React.CSSProperties;
}
export declare function PricingTier(props: PricingTierProps): JSX.Element;

// ProductSelector
export interface SelectorItem { id: string; label: string; detail?: string; }
export interface ProductSelectorProps {
  title?: string;
  items?: SelectorItem[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  style?: React.CSSProperties;
}
export declare function ProductSelector(props: ProductSelectorProps): JSX.Element;

// SidebarRow
export interface SidebarRowProps {
  label: string;
  /** Lucide icon name. */
  icon?: string;
  /** Active row fills with the action charcoal. */
  active?: boolean;
  count?: number | string;
  onClick?: () => void;
  style?: React.CSSProperties;
}
export declare function SidebarRow(props: SidebarRowProps): JSX.Element;

// Toast
export interface ToastProps {
  message: React.ReactNode;
  tone?: 'default' | 'error';
  /** Optional trailing InlineLink. */
  action?: React.ReactNode;
  onClose?: () => void;
  style?: React.CSSProperties;
}
export declare function Toast(props: ToastProps): JSX.Element;

// Band
/**
 * Full-bleed, square-cornered section band padded 48px 0. Pages are built by stacking bands on the neutral ladder.
 * @startingPoint section="Layout" subtitle="Section band on any ladder rung" viewport="1280x400"
 */
export interface BandProps {
  /** Ladder rung or chromatic band. forest and deep invert text to white. */
  tone?: 'white' | 'soft' | 'tint' | 'warm' | 'teal' | 'forest' | 'deep';
  /** CSS padding. Default "var(--space-section) 0" (48px 0). */
  padding?: string;
  /** Inner container: content (1600px, default), outer (1744px) or none. */
  container?: 'content' | 'outer' | 'none';
  as?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  innerStyle?: React.CSSProperties;
}
export declare function Band(props: BandProps): JSX.Element;

// EyebrowRule
export interface EyebrowRuleProps {
  style?: React.CSSProperties;
}
export declare function EyebrowRule(props: EyebrowRuleProps): JSX.Element;

// HeroBand
/**
 * Page-opening band on canvas-warm. Product template: Georgia headline + gold rule. Index template: light 300 sans headline.
 * @startingPoint section="Layout" subtitle="Hero band, serif product or light-sans index" viewport="1280x460"
 */
export interface HeroBandProps {
  /** "product" = Georgia serif + gold eyebrow rule; "index" = Source Sans 3 300 display, no rule. */
  template?: 'product' | 'index';
  title: React.ReactNode;
  lead?: React.ReactNode;
  /** Buttons; primary then secondary. */
  actions?: React.ReactNode;
  /** Right-hand column, usually a MediaFrame. */
  media?: React.ReactNode;
  /** End the band on an angled diagonal. */
  diagonal?: boolean;
  tone?: 'warm' | 'tint' | 'soft';
  /** Headline size step. */
  size?: 'xl' | 'lg' | 'md';
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function HeroBand(props: HeroBandProps): JSX.Element;
