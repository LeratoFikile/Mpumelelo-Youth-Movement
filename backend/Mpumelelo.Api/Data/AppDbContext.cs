using Microsoft.EntityFrameworkCore;
using Mpumelelo.Api.Models;

namespace Mpumelelo.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();

    public DbSet<Event> Events => Set<Event>();

    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();

    public DbSet<GalleryImage> GalleryImages => Set<GalleryImage>();
}