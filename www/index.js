// All www.chronowish.com does: send visitors to the same page on chronowish.com.
export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);
    return new Response(null, { status: 301, headers: { Location: `https://chronowish.com${pathname}${search}` } });
  },
};
