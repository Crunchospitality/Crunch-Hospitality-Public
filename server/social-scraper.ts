import puppeteer, { Browser, Page } from 'puppeteer';

export interface SocialMediaLinks {
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  twitter: string | null;
  youtube: string | null;
  yelp: string | null;
}

export interface InstagramProfile {
  handle: string;
  bio: string | null;
  followerCount: number | null;
  followingCount: number | null;
  postCount: number | null;
  isVerified: boolean;
  profilePicUrl: string | null;
  recentPosts: InstagramPost[];
  scrapedAt: Date;
}

export interface InstagramPost {
  imageUrl: string | null;
  caption: string | null;
  hashtags: string[];
  likes: number | null;
  comments: number | null;
  postedAt: string | null;
}

export interface SocialIntelligence {
  links: SocialMediaLinks;
  instagram: InstagramProfile | null;
  aestheticAnalysis: string | null;
  contentThemes: string[];
  postingFrequency: string | null;
  lastScraped: Date;
}

async function createBrowser(): Promise<Browser> {
  return await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--disable-gpu',
      '--window-size=1920x1080',
    ],
  });
}

export async function extractSocialLinksFromWebsite(websiteUrl: string): Promise<SocialMediaLinks> {
  const links: SocialMediaLinks = {
    instagram: null,
    facebook: null,
    tiktok: null,
    twitter: null,
    youtube: null,
    yelp: null,
  };

  if (!websiteUrl) {
    return links;
  }

  let browser: Browser | null = null;
  let page: Page | null = null;

  try {
    browser = await createBrowser();
    page = await browser.newPage();
    
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });
    
    const normalizedUrl = websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`;
    
    await page.goto(normalizedUrl, { 
      waitUntil: 'networkidle2',
      timeout: 15000 
    });

    const socialLinks = await page.evaluate(() => {
      const results = {
        instagram: null as string | null,
        facebook: null as string | null,
        tiktok: null as string | null,
        twitter: null as string | null,
        youtube: null as string | null,
        yelp: null as string | null,
      };

      const allLinks = Array.from(document.querySelectorAll('a[href]'));
      
      for (const link of allLinks) {
        const href = link.getAttribute('href') || '';
        const hrefLower = href.toLowerCase();
        
        // Extract Instagram - save as full URL
        if (hrefLower.includes('instagram.com/') && !results.instagram) {
          const match = href.match(/instagram\.com\/([^/?#]+)/i);
          if (match && match[1] && !['p', 'reel', 'stories', 'explore'].includes(match[1])) {
            const username = match[1].replace(/\/$/, '');
            results.instagram = `https://instagram.com/${username}`;
          }
        }
        
        // Extract Facebook - save as full URL
        if ((hrefLower.includes('facebook.com/') || hrefLower.includes('fb.com/')) && !results.facebook) {
          const match = href.match(/(?:facebook|fb)\.com\/([^/?#]+)/i);
          if (match && match[1] && !['sharer', 'share', 'dialog', 'plugins'].includes(match[1])) {
            const pageName = match[1].replace(/\/$/, '');
            results.facebook = `https://facebook.com/${pageName}`;
          }
        }
        
        // Extract TikTok - save as full URL
        if (hrefLower.includes('tiktok.com/@') && !results.tiktok) {
          const match = href.match(/tiktok\.com\/@([^/?#]+)/i);
          if (match && match[1]) {
            const username = match[1].replace(/\/$/, '');
            results.tiktok = `https://tiktok.com/@${username}`;
          }
        }
        
        // Extract Twitter/X - save as full URL
        if ((hrefLower.includes('twitter.com/') || hrefLower.includes('x.com/')) && !results.twitter) {
          const match = href.match(/(?:twitter|x)\.com\/([^/?#]+)/i);
          if (match && match[1] && !['intent', 'share', 'home'].includes(match[1])) {
            const username = match[1].replace(/\/$/, '');
            results.twitter = `https://x.com/${username}`;
          }
        }
        
        // Extract YouTube - save as full URL
        if (hrefLower.includes('youtube.com/') && !results.youtube) {
          const match = href.match(/youtube\.com\/(?:@|channel\/|c\/|user\/)?([^/?#]+)/i);
          if (match && match[1] && !['watch', 'embed', 'playlist'].includes(match[1])) {
            const channel = match[1].replace(/\/$/, '');
            results.youtube = `https://youtube.com/@${channel}`;
          }
        }
        
        // Extract Yelp - save as full URL
        if (hrefLower.includes('yelp.com/biz/') && !results.yelp) {
          const match = href.match(/yelp\.com\/biz\/([^/?#]+)/i);
          if (match && match[1]) {
            const bizId = match[1].replace(/\/$/, '');
            results.yelp = `https://yelp.com/biz/${bizId}`;
          }
        }
      }

      return results;
    });

    return socialLinks;

  } catch (error) {
    console.error(`Error extracting social links from ${websiteUrl}:`, error);
    return links;
  } finally {
    if (page) {
      await page.close().catch(() => {});
    }
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}

export async function scrapeInstagramProfile(handle: string): Promise<InstagramProfile | null> {
  if (!handle) {
    return null;
  }

  const cleanHandle = handle.replace(/^@/, '').replace(/\/$/, '');
  
  let browser: Browser | null = null;
  let page: Page | null = null;

  try {
    browser = await createBrowser();
    page = await browser.newPage();
    
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1');
    await page.setViewport({ width: 375, height: 812, isMobile: true });
    
    const profileUrl = `https://www.instagram.com/${cleanHandle}/`;
    
    await page.goto(profileUrl, { 
      waitUntil: 'networkidle2',
      timeout: 20000 
    });

    await new Promise(resolve => setTimeout(resolve, 2000));

    const profileData = await page.evaluate(() => {
      const getText = (selector: string): string | null => {
        const el = document.querySelector(selector);
        return el ? el.textContent?.trim() || null : null;
      };

      const parseCount = (text: string | null): number | null => {
        if (!text) return null;
        const normalized = text.toLowerCase().replace(/,/g, '');
        if (normalized.includes('k')) {
          return Math.round(parseFloat(normalized) * 1000);
        }
        if (normalized.includes('m')) {
          return Math.round(parseFloat(normalized) * 1000000);
        }
        const num = parseInt(normalized, 10);
        return isNaN(num) ? null : num;
      };

      let bio: string | null = null;
      const bioSection = document.querySelector('header section > div:last-child');
      if (bioSection) {
        const bioSpan = bioSection.querySelector('span');
        bio = bioSpan?.textContent?.trim() || null;
      }

      const metaDescription = document.querySelector('meta[property="og:description"]');
      if (!bio && metaDescription) {
        const content = metaDescription.getAttribute('content');
        if (content) {
          const bioMatch = content.match(/"([^"]+)"/);
          bio = bioMatch ? bioMatch[1] : null;
        }
      }

      const statsElements = document.querySelectorAll('header section ul li');
      let postCount: number | null = null;
      let followerCount: number | null = null;
      let followingCount: number | null = null;

      statsElements.forEach((stat, index) => {
        const text = stat.textContent || '';
        const count = parseCount(text.split(' ')[0]);
        if (index === 0) postCount = count;
        if (index === 1) followerCount = count;
        if (index === 2) followingCount = count;
      });

      const isVerified = !!document.querySelector('header [aria-label="Verified"]') || 
                         !!document.querySelector('header svg[aria-label="Verified"]');

      const profilePicEl = document.querySelector('header img[alt*="profile"]') as HTMLImageElement;
      const profilePicUrl = profilePicEl?.src || null;

      const posts: Array<{
        imageUrl: string | null;
        caption: string | null;
        hashtags: string[];
        likes: number | null;
        comments: number | null;
        postedAt: string | null;
      }> = [];

      const postElements = document.querySelectorAll('article > div > div > div a[href*="/p/"]');
      postElements.forEach((postEl, index) => {
        if (index >= 9) return;
        
        const img = postEl.querySelector('img') as HTMLImageElement;
        const imageUrl = img?.src || null;
        const alt = img?.alt || '';
        
        const hashtags = alt.match(/#\w+/g) || [];
        
        posts.push({
          imageUrl,
          caption: alt || null,
          hashtags,
          likes: null,
          comments: null,
          postedAt: null,
        });
      });

      return {
        bio,
        followerCount,
        followingCount,
        postCount,
        isVerified,
        profilePicUrl,
        posts,
      };
    });

    return {
      handle: cleanHandle,
      bio: profileData.bio,
      followerCount: profileData.followerCount,
      followingCount: profileData.followingCount,
      postCount: profileData.postCount,
      isVerified: profileData.isVerified,
      profilePicUrl: profileData.profilePicUrl,
      recentPosts: profileData.posts,
      scrapedAt: new Date(),
    };

  } catch (error) {
    console.error(`Error scraping Instagram profile @${handle}:`, error);
    return null;
  } finally {
    if (page) {
      await page.close().catch(() => {});
    }
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}

export async function gatherSocialIntelligence(
  websiteUrl: string | null,
  existingInstagram: string | null
): Promise<SocialIntelligence> {
  const result: SocialIntelligence = {
    links: {
      instagram: existingInstagram,
      facebook: null,
      tiktok: null,
      twitter: null,
      youtube: null,
      yelp: null,
    },
    instagram: null,
    aestheticAnalysis: null,
    contentThemes: [],
    postingFrequency: null,
    lastScraped: new Date(),
  };

  try {
    if (websiteUrl) {
      console.log(`Extracting social links from website: ${websiteUrl}`);
      const extractedLinks = await extractSocialLinksFromWebsite(websiteUrl);
      
      result.links.instagram = extractedLinks.instagram || existingInstagram;
      result.links.facebook = extractedLinks.facebook;
      result.links.tiktok = extractedLinks.tiktok;
      result.links.twitter = extractedLinks.twitter;
      result.links.youtube = extractedLinks.youtube;
      result.links.yelp = extractedLinks.yelp;
      
      console.log('Extracted social links:', result.links);
    }

    const instagramHandle = result.links.instagram;
    if (instagramHandle) {
      console.log(`Scraping Instagram profile: @${instagramHandle}`);
      result.instagram = await scrapeInstagramProfile(instagramHandle);
      
      if (result.instagram && result.instagram.recentPosts.length > 0) {
        const allHashtags: string[] = [];
        result.instagram.recentPosts.forEach(post => {
          allHashtags.push(...post.hashtags);
        });
        
        const hashtagCounts = allHashtags.reduce((acc, tag) => {
          acc[tag] = (acc[tag] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        result.contentThemes = Object.entries(hashtagCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([tag]) => tag);

        if (result.instagram.postCount && result.instagram.postCount > 0) {
          if (result.instagram.postCount < 50) {
            result.postingFrequency = 'Low (less than 50 posts total)';
          } else if (result.instagram.postCount < 200) {
            result.postingFrequency = 'Moderate (50-200 posts)';
          } else if (result.instagram.postCount < 500) {
            result.postingFrequency = 'Active (200-500 posts)';
          } else {
            result.postingFrequency = 'Very Active (500+ posts)';
          }
        }

        const captions = result.instagram.recentPosts
          .map(p => p.caption)
          .filter(Boolean)
          .join(' ');
        
        if (captions.toLowerCase().includes('cocktail') || 
            captions.toLowerCase().includes('drink') ||
            captions.toLowerCase().includes('bar')) {
          result.aestheticAnalysis = 'Beverage-focused content';
        } else if (captions.toLowerCase().includes('food') || 
                   captions.toLowerCase().includes('dish') ||
                   captions.toLowerCase().includes('chef')) {
          result.aestheticAnalysis = 'Food-focused content';
        } else {
          result.aestheticAnalysis = 'Mixed content';
        }
      }
    }

  } catch (error) {
    console.error('Error gathering social intelligence:', error);
  }

  return result;
}

export async function shutdownSocialScraper(): Promise<void> {
  await closeBrowser();
}
