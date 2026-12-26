// www ve eski workers.dev adresini aynı sayfanın yeni adresine kalıcı olarak yönlendirir.
export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);
    const target = new URL("https://kipiroyun.com");
    target.pathname = pathname;
    target.search = search;
    return Response.redirect(target.href, 301);
  },
};
