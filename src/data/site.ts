export interface Project {
  title: string;
  blurb: string;
  tags: string[];
  href?: string;
}

export const site = {
  name: 'James Tran',
  role: 'Vai trò / chức danh',
  tagline: 'Một câu giới thiệu ngắn về bạn sẽ nằm ở đây.',
  email: 'email@example.com',
  links: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
  ],
};

export const projects: Project[] = [
  { title: 'Tên dự án 1', blurb: 'Mô tả ngắn về dự án 1.', tags: ['Công nghệ A', 'Công nghệ B'], href: 'https://example.com/' },
  { title: 'Tên dự án 2', blurb: 'Mô tả ngắn về dự án 2.', tags: ['Công nghệ A', 'Công nghệ C'] },
  { title: 'Tên dự án 3', blurb: 'Mô tả ngắn về dự án 3.', tags: ['Công nghệ B', 'Công nghệ C'] },
];

export const experience = [
  { period: '20XX – nay', place: 'Tên nơi làm việc 1', role: 'Vị trí 1' },
  { period: '20XX – 20XX', place: 'Tên nơi làm việc 2', role: 'Vị trí 2' },
];
