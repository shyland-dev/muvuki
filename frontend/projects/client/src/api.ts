/** Uma pergunta ao servidor. Com a chave do perfil vai por POST: assim ela não aparece em endereço nenhum. */
export async function askApi<T>(path: string, secret?: string | object): Promise<T> {
  const body = typeof secret === 'string' ? { key: secret } : secret;
  const answer = await fetch(`/api/${path}`, {
    cache: 'no-store',
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (!answer.ok) throw new Error(String(answer.status));
  return (await answer.json()) as T;
}
