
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
    private readonly AppDbContext _context;

    public EventsController(AppDbContext context)
    {
        _context = context;
    }

    // Public: Get all published events
    [HttpGet]
    public async Task<IActionResult> GetEvents()
    {
        var events = await _context.Events
            .Where(e => e.IsPublished)
            .OrderBy(e => e.EventDate)
            .ToListAsync();

        return Ok(events);
    }

    // Public: Get one published event
    [HttpGet("{id}")]
    public async Task<IActionResult> GetEvent(int id)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null || !eventItem.IsPublished)
            return NotFound();

        return Ok(eventItem);
    }

    // Admin: Get all events, including unpublished events
    [Authorize(Roles = "Admin")]
    [HttpGet("admin")]
    public async Task<IActionResult> GetAllEvents()
    {
        var events = await _context.Events
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync();

        return Ok(events);
    }

    // Admin: Create an event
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

    // Admin: Update an event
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

    // Admin: Publish or unpublish an event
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

    // Admin: Delete an event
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
}
