export default function Card({ className = '', children, as: Tag = 'section' }) {
  return <Tag className={`glass-panel p-5 sm:p-6 ${className}`}>{children}</Tag>;
}
