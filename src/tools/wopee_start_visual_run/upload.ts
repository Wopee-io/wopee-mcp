// How an agent on a remote connection uploads its screenshots. No runtime imports.

/** The api's upload address and credential for one run, valid until `expiresAt` (ISO time). */
export interface UploadWindow {
  url: string;
  credential: string;
  expiresAt: string;
}

/** What the start tool tells the agent about uploading: a command to run, and until when. */
export const describeUpload = ({ url, credential, expiresAt }: UploadWindow) => ({
  command: `curl -sS --upload-file <file.png> -H 'Authorization: Bearer ${credential}' '${url}/<index>.png'`,
  expiresAt,
  how: `Run the command in a shell for each screenshot, before its wopee_check_visual, with an index from 1 to 999 (in Windows PowerShell write curl.exe). A stored file answers with its index; anything else answers with an error that says what to do. The same credential works for the whole run until expiresAt; after that, start a new run. To keep the page's HTML too, upload it the same way to <index>.html. PNG up to 25 MB, HTML up to 10 MB. The credential only uploads to this run; do not save or post it.`,
});
