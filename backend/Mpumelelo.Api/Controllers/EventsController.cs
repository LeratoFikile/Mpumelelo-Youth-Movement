
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mpumelelo.Api.Data;
using Mpumelelo.Api.DTOs;
using Mpumelelo.Api.Models;

namespace Mpumelelo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController : ControllerBase
{
    private const long MaxImageSize = 5 * 1024 * 1024;

    private readonly AppDbContext _context;

    public EventsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetEvents()
    {
        var events = await _context.Events
            .Where(e => e.IsPublished)
            .OrderBy(e => e.EventDate)
            .ToListAsync();

        return Ok(events);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetEvent(int id)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null || !eventItem.IsPublished)
            return NotFound();

        return Ok(eventItem);
    }

    [Authorize(Roles = "Admin")]
    [HttpGet("admin")]
    public async Task<IActionResult> GetAllEvents()
    {
        var events = await _context.Events
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync();

        return Ok(events);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> CreateEvent(EventRequest request)
    {
        var eventItem = new Event
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            EventDate = request.EventDate.UtcDateTime,
            Location = string.IsNullOrWhiteSpace(request.Location)
                ? null
                : request.Location.Trim(),
            IsPublished = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Events.Add(eventItem);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetEvent),
            new { id = eventItem.Id },
            eventItem
        );
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateEvent(
        int id,
        EventRequest request)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null)
            return NotFound();

        eventItem.Title = request.Title.Trim();
        eventItem.Description = request.Description.Trim();
        eventItem.EventDate = request.EventDate.UtcDateTime;
        eventItem.Location = string.IsNullOrWhiteSpace(request.Location)
            ? null
            : request.Location.Trim();
        eventItem.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(eventItem);
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id}/publish")]
    public async Task<IActionResult> SetEventPublished(
        int id,
        [FromQuery] bool published)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null)
            return NotFound();

        eventItem.IsPublished = published;
        eventItem.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(eventItem);
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteEvent(int id)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null)
            return NotFound();

        _context.Events.Remove(eventItem);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // Admin: Upload or replace an event cover image.
    [Authorize(Roles = "Admin")]
    [HttpPost("{id}/cover-image")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadCoverImage(
        int id,
        IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Please select an image." });

        if (file.Length > MaxImageSize)
            return BadRequest(new { message = "The image must be 5 MB or smaller." });

        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null)
            return NotFound(new { message = "Event not found." });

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

        eventItem.CoverImageData = imageData;
        eventItem.CoverImageContentType = contentType;
        eventItem.CoverImageFileName = Path.GetFileName(file.FileName);
        eventItem.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Event cover image uploaded successfully.",
            eventId = eventItem.Id,
            hasCoverImage = true
        });
    }

    // Public for published events; authenticated admins can also preview unpublished events.
    [HttpGet("{id}/cover-image")]
    public async Task<IActionResult> GetCoverImage(int id)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null ||
            (!eventItem.IsPublished && !User.IsInRole("Admin")))
        {
            return NotFound();
        }

        if (eventItem.CoverImageData == null ||
            string.IsNullOrWhiteSpace(eventItem.CoverImageContentType))
        {
            return NotFound();
        }

        return File(
            eventItem.CoverImageData,
            eventItem.CoverImageContentType
        );
    }
}
