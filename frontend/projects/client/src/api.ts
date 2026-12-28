/** Uma pergunta ao servidor. Com a chave do perfil vai por POST: assim ela não aparece em endereço nenhum. */
export async function askApi<T>(path: string, key?: string): Promise<T> {
  const answer = await fetch(`/api/${path}`, {
    cache: 'no-store',
    ...(key && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    }),
  });
  if (!answer.ok) throw new Error(String(answer.status));
  return (await answer.json()) as T;
}
