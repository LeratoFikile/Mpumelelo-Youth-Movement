
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mpumelelo.Api.Data;
using Mpumelelo.Api.DTOs;
using Mpumelelo.Api.Models;

namespace Mpumelelo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GalleryController : ControllerBase
{
    private const long MaxImageSize = 5 * 1024 * 1024;

    private readonly AppDbContext _context;

    public GalleryController(AppDbContext context)
    {
        _context = context;
    }

    // Public: retrieve published gallery images.
    [HttpGet]
    public async Task<IActionResult> GetGallery()
    {
        var images = await _context.GalleryImages
            .Where(image => image.IsPublished)
            .OrderByDescending(image => image.CreatedAt)
            .ToListAsync();

        return Ok(images);
    }

    // Admin: retrieve all gallery images.
    [Authorize(Roles = "Admin")]
    [HttpGet("admin")]
    public async Task<IActionResult> GetAllImages()
    {
        var images = await _context.GalleryImages
            .OrderByDescending(image => image.CreatedAt)
            .ToListAsync();

        return Ok(images);
    }

    // Admin: create a gallery entry.
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> CreateImage(GalleryImageRequest request)
    {
        if (request.EventId.HasValue &&
            !await _context.Events.AnyAsync(e => e.Id == request.EventId.Value))
        {
            return BadRequest(new { message = "The selected event does not exist." });
        }

        var image = new GalleryImage
        {
            Caption = request.Caption.Trim(),
            EventId = request.EventId,
            IsPublished = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.GalleryImages.Add(image);
        await _context.SaveChangesAsync();

        return Ok(image);
    }

    // Admin: update caption or linked event.
    [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateImage(
        int id,
        GalleryImageRequest request)
    {
        var image = await _context.GalleryImages.FindAsync(id);

        if (image == null)
            return NotFound();

        if (request.EventId.HasValue &&
            !await _context.Events.AnyAsync(e => e.Id == request.EventId.Value))
        {
            return BadRequest(new { message = "The selected event does not exist." });
        }

        image.Caption = request.Caption.Trim();
        image.EventId = request.EventId;
        image.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(image);
    }

    // Admin: upload or replace a gallery image.
    [Authorize(Roles = "Admin")]
    [HttpPost("{id}/image")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage(int id, IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Please select an image." });

        if (file.Length > MaxImageSize)
            return BadRequest(new { message = "The image must be 5 MB or smaller." });

        var image = await _context.GalleryImages.FindAsync(id);

        if (image == null)
            return NotFound(new { message = "Gallery entry not found." });

        await using var stream = new MemoryStream();
        await file.CopyToAsync(stream);

        var imageData = stream.ToArray();
        string? contentType = null;

        if (imageData.Length >= 3 &&
            imageData[0] == 0xFF &&
            imageData[1] == 0xD8 &&
            imageData[2] == 0xFF)
        {
            contentType = "image/jpeg";
        }
        else if (imageData.Length >= 8 &&
            imageData[0] == 0x89 &&
            imageData[1] == 0x50 &&
            imageData[2] == 0x4E &&
            imageData[3] == 0x47 &&
            imageData[4] == 0x0D &&
            imageData[5] == 0x0A &&
            imageData[6] == 0x1A &&
            imageData[7] == 0x0A)
        {
            contentType = "image/png";
        }
        else if (imageData.Length >= 12 &&
            imageData[0] == 0x52 &&
            imageData[1] == 0x49 &&
            imageData[2] == 0x46 &&
            imageData[3] == 0x46 &&
            imageData[8] == 0x57 &&
            imageData[9] == 0x45 &&
            imageData[10] == 0x42 &&
            imageData[11] == 0x50)
        {
            contentType = "image/webp";
        }

        if (contentType == null)
        {
            return BadRequest(new
            {
                message = "Only valid JPEG, PNG, and WebP images are supported."
            });
        }

        image.ImageData = imageData;
        image.ContentType = contentType;
        image.FileName = Path.GetFileName(file.FileName);
        image.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Gallery image uploaded successfully.",
            imageId = image.Id,
            hasImage = true
        });
    }

    // Public for published images; admins can preview unpublished images.
    [HttpGet("{id}/image")]
    public async Task<IActionResult> GetImage(int id)
    {
        var image = await _context.GalleryImages.FindAsync(id);

        if (image == null ||
            (!image.IsPublished && !User.IsInRole("Admin")))
        {
            return NotFound();
        }

        if (image.ImageData == null ||
            string.IsNullOrWhiteSpace(image.ContentType))
        {
            return NotFound();
        }

        return File(image.ImageData, image.ContentType);
    }

    // Admin: publish or unpublish an image.
    [Authorize(Roles = "Admin")]
    [HttpPatch("{id}/publish")]
    public async Task<IActionResult> SetPublished(
        int id,
        [FromQuery] bool published)
    {
        var image = await _context.GalleryImages.FindAsync(id);

        if (image == null)
            return NotFound();

        if (published && image.ImageData == null)
        {
            return BadRequest(new
            {
                message = "Upload an image before publishing this gallery entry."
            });
        }

        image.IsPublished = published;
        image.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(image);
    }

    // Admin: delete a gallery entry.
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteImage(int id)
    {
        var image = await _context.GalleryImages.FindAsync(id);

        if (image == null)
            return NotFound();

        _context.GalleryImages.Remove(image);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
