import { CmsService, InMemoryRepository } from "./service";
import { hashToken, id, now } from "./core";

// Demo seed - only used when DATABASE_URL is empty. Resets on restart.
export const DEMO = {
  owner: { email: "demo@contentia.app", password: "demo1234" },
  editor: { email: "editor@contentia.app", password: "demo1234" },
  publisher: { email: "publisher@contentia.app", password: "demo1234" },
  viewer: { email: "viewer@contentia.app", password: "demo1234" },
  apiKey: "cms_demo_contentia_delivery_key_0001",
};

export function seedDemo(service: CmsService) {
  const owner = service.signup(DEMO.owner.email, "Demo Owner", DEMO.owner.password);
  const ownerUser = service.userForToken(owner.token);
  const org = service.createOrganization(ownerUser, "Demo Company");
  const project = service.createProject(ownerUser, org.id, "Company Website");
  for (const [who, role] of [[DEMO.editor, "editor"], [DEMO.publisher, "publisher"], [DEMO.viewer, "viewer"]] as const) {
    service.signup(who.email, role[0]!.toUpperCase() + role.slice(1), who.password);
    service.addMember(ownerUser, project.id, who.email, role);
  }
  service.createDocumentType(ownerUser, project.id, { name: "author", title: "Author", fields: [
    { name: "name", title: "Name", type: "text", required: true, localized: true },
    { name: "bio", title: "Bio", type: "textarea", localized: true },
  ]});
  service.createDocumentType(ownerUser, project.id, { name: "article", title: "Article", fields: [
    { name: "title", title: "Title", type: "text", required: true, localized: true },
    { name: "slug", title: "Slug", type: "slug", required: true },
    { name: "author", title: "Author", type: "reference", referenceTo: ["author"] },
    { name: "category", title: "Category", type: "select", options: ["News", "Guides", "Product"] },
    { name: "body", title: "Body", type: "richText", localized: true },
    { name: "featured", title: "Featured", type: "boolean" },
  ]});
  service.createDocumentType(ownerUser, project.id, { name: "page", title: "Page", fields: [
    { name: "title", title: "Title", type: "text", required: true, localized: true },
    { name: "slug", title: "Slug", type: "slug", required: true },
    { name: "sections", title: "Sections", type: "sections" },
  ]});
  const author = service.createDocument(ownerUser, project.id, "author", { name: { en: "Sara Haddad", ar: "سارة حداد" }, bio: { en: "Content lead", ar: "مسؤولة المحتوى" } });
  service.publish(ownerUser, author.id);
  const article = service.createDocument(ownerUser, project.id, "article", {
    title: { en: "Welcome to Contentia", ar: "مرحباً بكم في كونتينتيا" }, slug: "welcome",
    author: author.id, category: "News", featured: true,
    body: { en: ["Structured content, delivered anywhere.", "Edit in English and Arabic from one studio."], ar: ["محتوى منظم يصل إلى أي مكان.", "حرر بالإنجليزية والعربية من استوديو واحد."] },
  });
  service.publish(ownerUser, article.id);
  service.createDocument(ownerUser, project.id, "article", {
    title: { en: "Draft: pricing announcement", ar: "مسودة: إعلان الأسعار" }, slug: "pricing-draft", category: "Product",
    body: { en: ["Not published yet - must never appear in the delivery API."] },
  });
  const page = service.createDocument(ownerUser, project.id, "page", {
    title: { en: "Home", ar: "الرئيسية" }, slug: "home",
    sections: [
      { _type: "hero", heading: "Content for every channel", description: "Model once, publish everywhere.", primaryLabel: "Start free", primaryHref: "/signup" },
      { _type: "featureGrid", heading: "Why teams switch", description: "Drafts, versions, roles, webhooks and an Arabic-ready studio." },
      { _type: "cta", heading: "Launch your content platform", primaryLabel: "Create account", primaryHref: "/signup" },
    ],
  });
  service.publish(ownerUser, page.id);
  service.state.apiKeys.push({ id: id("key"), projectId: project.id, environmentKey: "production", name: "Demo delivery key", keyHash: hashToken(DEMO.apiKey), prefix: DEMO.apiKey.slice(0, 12), createdBy: ownerUser.id, createdAt: now(), revokedAt: null, lastUsedAt: null });
  service.audit("demo.seeded", ownerUser.id, project.id, "Demo workspace (in-memory, resets on restart)");
  return { projectId: project.id };
}

export function demoService() {
  const s = new CmsService(new InMemoryRepository());
  seedDemo(s);
  return s;
}
