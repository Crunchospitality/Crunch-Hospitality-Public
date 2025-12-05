import { parse as parseHTML } from 'node-html-parser';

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
    console.log(`[SOCIAL SCRAPER] No website URL provided`);
    return links;
  }

  try {
    const normalizedUrl = websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`;
    console.log(`[SOCIAL SCRAPER] Fetching website: ${normalizedUrl}`);
    
    const response = await fetch(normalizedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      redirect: 'follow',
    });

    if (!response.ok) {
      console.log(`[SOCIAL SCRAPER] Failed to fetch ${normalizedUrl}: ${response.status}`);
      return links;
    }

    const html = await response.text();
    console.log(`[SOCIAL SCRAPER] Got ${html.length} bytes of HTML`);
    
    const root = parseHTML(html);
    const allLinks = root.querySelectorAll('a[href]');
    console.log(`[SOCIAL SCRAPER] Found ${allLinks.length} links on page`);
    
    for (const link of allLinks) {
      const href = link.getAttribute('href') || '';
      const hrefLower = href.toLowerCase();
      
      // Extract Instagram
      if (hrefLower.includes('instagram.com/') && !links.instagram) {
        const match = href.match(/instagram\.com\/([^/?#]+)/i);
        if (match && match[1] && !['p', 'reel', 'stories', 'explore'].includes(match[1])) {
          const username = match[1].replace(/\/$/, '');
          links.instagram = `https://instagram.com/${username}`;
          console.log(`[SOCIAL SCRAPER] Found Instagram: ${links.instagram}`);
        }
      }
      
      // Extract Facebook
      if ((hrefLower.includes('facebook.com/') || hrefLower.includes('fb.com/')) && !links.facebook) {
        const match = href.match(/(?:facebook|fb)\.com\/([^/?#]+)/i);
        if (match && match[1] && !['sharer', 'share', 'dialog', 'plugins'].includes(match[1])) {
          const pageName = match[1].replace(/\/$/, '');
          links.facebook = `https://facebook.com/${pageName}`;
          console.log(`[SOCIAL SCRAPER] Found Facebook: ${links.facebook}`);
        }
      }
      
      // Extract TikTok
      if (hrefLower.includes('tiktok.com/@') && !links.tiktok) {
        const match = href.match(/tiktok\.com\/@([^/?#]+)/i);
        if (match && match[1]) {
          const username = match[1].replace(/\/$/, '');
          links.tiktok = `https://tiktok.com/@${username}`;
          console.log(`[SOCIAL SCRAPER] Found TikTok: ${links.tiktok}`);
        }
      }
      
      // Extract Twitter/X
      if ((hrefLower.includes('twitter.com/') || hrefLower.includes('x.com/')) && !links.twitter) {
        const match = href.match(/(?:twitter|x)\.com\/([^/?#]+)/i);
        if (match && match[1] && !['intent', 'share', 'home'].includes(match[1])) {
          const username = match[1].replace(/\/$/, '');
          links.twitter = `https://x.com/${username}`;
          console.log(`[SOCIAL SCRAPER] Found Twitter: ${links.twitter}`);
        }
      }
      
      // Extract YouTube
      if (hrefLower.includes('youtube.com/') && !links.youtube) {
        const match = href.match(/youtube\.com\/(?:@|channel\/|c\/|user\/)?([^/?#]+)/i);
        if (match && match[1] && !['watch', 'embed', 'playlist'].includes(match[1])) {
          const channel = match[1].replace(/\/$/, '');
          links.youtube = `https://youtube.com/@${channel}`;
          console.log(`[SOCIAL SCRAPER] Found YouTube: ${links.youtube}`);
        }
      }
      
      // Extract Yelp
      if (hrefLower.includes('yelp.com/biz/') && !links.yelp) {
        const match = href.match(/yelp\.com\/biz\/([^/?#]+)/i);
        if (match && match[1]) {
          const bizId = match[1].replace(/\/$/, '');
          links.yelp = `https://yelp.com/biz/${bizId}`;
          console.log(`[SOCIAL SCRAPER] Found Yelp: ${links.yelp}`);
        }
      }
    }

    console.log(`[SOCIAL SCRAPER] Final extracted links:`, links);
    return links;

  } catch (error: any) {
    console.error(`[SOCIAL SCRAPER] Error extracting social links from ${websiteUrl}:`, error.message);
    return links;
  }
}

export async function scrapeInstagramProfile(handle: string): Promise<InstagramProfile | null> {
  if (!handle) {
    return null;
  }

  const cleanHandle = handle.replace(/^@/, '').replace(/\/$/, '').replace(/https?:\/\/instagram\.com\//i, '');
  console.log(`[SOCIAL SCRAPER] Instagram profile scraping for @${cleanHandle} - returning basic profile`);
  
  return {
    handle: cleanHandle,
    bio: null,
    followerCount: null,
    followingCount: null,
    postCount: null,
    isVerified: false,
    profilePicUrl: null,
    recentPosts: [],
    scrapedAt: new Date(),
  };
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
  // No cleanup needed for fetch-based scraper
}
