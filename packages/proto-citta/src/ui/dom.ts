type Child = Node | string | false | undefined;

/** Crea un elemento con classe e figli; le stringhe diventano testo, mai HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = '',
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  for (const c of children) if (c) node.append(c);
  return node;
}

export function button(cls: string, label: string, onTap: () => void): HTMLButtonElement {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', onTap);
  return b;
}
