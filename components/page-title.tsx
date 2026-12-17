type Props = {
  title: string;
  lead?: React.ReactNode;
};

// 各ページ上部の大きい見出しと説明
export function PageTitle({ title, lead }: Props) {
  return (
    <div className="px-4 pt-8 pb-6 text-center md:pt-[34px]">
      <h1 className="text-outline animate-pop-in font-rock text-[34px] md:text-5xl">{title}</h1>
      {lead && <p className="mx-auto mt-2 max-w-[900px] text-[13px] font-black text-muted md:text-[15px]">{lead}</p>}
    </div>
  );
}
