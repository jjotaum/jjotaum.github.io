const params = new URLSearchParams(window.location.search);
const postFile = params.get("post");
const header = document.getElementById("post-header");
const content = document.getElementById("content");

function escapeHtml(value = "") {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function estimateReadTime(markdown) {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

function removeMarkdownTitle(markdown) {
  return markdown.replace(/^#\s+.+(?:\r?\n){1,2}/, "");
}

if (!postFile) {
  header.innerHTML = `
    <a class="post-back" href="blog.html">← All Articles</a>
    <h1>Post not found</h1>
  `;
  content.innerHTML = "<p>This article could not be found.</p>";
} else {
  Promise.all([
    fetch("posts/posts.json").then((response) => response.json()),
    fetch(`posts/${encodeURIComponent(postFile)}.md`).then((response) => {
      if (!response.ok) throw new Error("Post not found");
      return response.text();
    }),
  ])
    .then(([posts, markdown]) => {
      const post = posts.find((item) => item.filename === postFile);
      if (!post) throw new Error("Post not found");

      const tags = (post.tags || [])
        .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
        .join("");

      header.innerHTML = `
        <a class="post-back" href="blog.html">← All Articles</a>
        <h1>${escapeHtml(post.title)}</h1>
        <div class="post-meta">
          <time datetime="${escapeHtml(post.date)}">${formatDate(post.date)}</time>
          <span aria-hidden="true">·</span>
          <span>${estimateReadTime(markdown)}</span>
        </div>
        ${tags ? `<div class="post-tags">${tags}</div>` : ""}
      `;
      content.innerHTML = marked.parse(removeMarkdownTitle(markdown));
    })
    .catch(() => {
      header.innerHTML = `
        <a class="post-back" href="blog.html">← All Articles</a>
        <h1>Post not found</h1>
      `;
      content.innerHTML = "<p>This article could not be loaded.</p>";
    });
}
