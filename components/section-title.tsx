type Props = {
  children: React.ReactNode;
  className?: string;
};

// 白抜き＋黒フチの見出し（RocknRoll One）
export function SectionTitle({ children, className = "" }: Props) {
  return <h2 className={`text-outline font-rock text-[30px] md:text-5xl ${className}`}>{children}</h2>;
}
